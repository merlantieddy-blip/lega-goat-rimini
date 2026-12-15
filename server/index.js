import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import express from "express";
import {
  hashPassword,
  safeEqualPin,
  signToken,
  verifyPassword,
  verifyToken,
} from "./auth.js";
import {
  MIN_PLAYERS,
  advanceScheduleIfRoundCompleted,
  buildCalendarView,
  buildLeaderboard,
  generateRoundRobinCalendar,
} from "./league.js";
import { initStore, isPersistentDb, mutateDb, readDb } from "./store.js";

function loadDotEnv() {
  const envPath = path.resolve(".env");
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim();
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

loadDotEnv();

const PORT = Number(process.env.PORT || 3000);
const ADMIN_PIN = process.env.ADMIN_PIN || "2005";

const app = express();
app.use(express.json({ limit: "4mb" }));

function getBearerUser(req) {
  const auth = req.headers.authorization || "";
  if (!auth.startsWith("Bearer ")) return null;
  const payload = verifyToken(auth.slice(7).trim());
  if (!payload) return null;
  const db = readDb();
  return db.users.find((u) => u.id === payload.sub) || null;
}

function requireAuth(req, res, next) {
  const user = getBearerUser(req);
  if (!user) {
    return res.status(401).json({ error: "Autenticazione richiesta." });
  }
  req.user = user;
  return next();
}

function requireAdmin(req, res, next) {
  const pin = req.headers["x-admin-pin"];
  if (!safeEqualPin(pin, ADMIN_PIN)) {
    return res.status(403).json({ error: "PIN admin non valido." });
  }
  return next();
}

function sanitizePlayer(player) {
  if (!player) return null;
  return {
    id: player.id,
    nickname: player.nickname,
    decks: player.decks,
    created_at: player.created_at,
  };
}

// Health check
app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    now: new Date().toISOString(),
    persistentDb: isPersistentDb(),
  });
});

// Auth endpoints
app.post("/api/auth/register", async (req, res) => {
  const email = String(req.body?.email || "").trim().toLowerCase();
  const password = String(req.body?.password || "");

  if (!email || !email.includes("@") || email.length > 120) {
    return res.status(400).json({ error: "Inserisci un indirizzo email valido." });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: "La password deve avere almeno 6 caratteri." });
  }

  try {
    const result = await mutateDb((db) => {
      if (db.users.some((u) => u.email === email)) {
        return { conflict: true };
      }
      const user = {
        id: crypto.randomUUID(),
        email,
        password_hash: hashPassword(password),
        created_at: new Date().toISOString(),
      };
      db.users.push(user);
      return { user };
    });

    if (result.conflict) {
      return res.status(409).json({ error: "Esiste già un account con questa email." });
    }

    const token = signToken(result.user);
    return res.status(201).json({
      token,
      user: { id: result.user.id, email: result.user.email },
    });
  } catch {
    return res.status(500).json({ error: "Errore interno durante la registrazione." });
  }
});

app.post("/api/auth/login", (req, res) => {
  const email = String(req.body?.email || "").trim().toLowerCase();
  const password = String(req.body?.password || "");

  const db = readDb();
  const user = db.users.find((u) => u.email === email);
  if (!user || !verifyPassword(password, user.password_hash)) {
    return res.status(401).json({ error: "Email o password non validi." });
  }

  const token = signToken(user);
  return res.json({
    token,
    user: { id: user.id, email: user.email },
  });
});

app.get("/api/auth/me", requireAuth, (req, res) => {
  const db = readDb();
  const player = db.players.find((p) => p.user_id === req.user.id) || null;
  res.json({
    user: { id: req.user.id, email: req.user.email },
    player: sanitizePlayer(player),
  });
});

// Public league routes
app.get("/api/leaderboard", (_req, res) => {
  const db = readDb();
  res.json(buildLeaderboard(db));
});

app.get("/api/calendar", (_req, res) => {
  const db = readDb();
  res.json(buildCalendarView(db));
});

app.get("/api/players", (_req, res) => {
  const db = readDb();
  res.json(db.players.map(sanitizePlayer));
});

// Authenticated player routes
app.get("/api/me/player", requireAuth, (req, res) => {
  const db = readDb();
  const player = db.players.find((p) => p.user_id === req.user.id) || null;
  res.json(sanitizePlayer(player));
});

app.put("/api/me/player", requireAuth, async (req, res) => {
  const nickname = String(req.body?.nickname || "").trim();
  const rawDecks = Array.isArray(req.body?.decks) ? req.body.decks : [];
  const decks = rawDecks
    .map((d) => String(d || "").trim())
    .filter(Boolean)
    .slice(0, 2);

  if (nickname.length < 2 || nickname.length > 24) {
    return res
      .status(400)
      .json({ error: "Il nickname deve essere lungo tra 2 e 24 caratteri." });
  }
  if (decks.length < 1) {
    return res.status(400).json({ error: "Inserisci almeno un deck." });
  }
  if (decks.some((d) => d.length > 40)) {
    return res
      .status(400)
      .json({ error: "Ogni nome deck può avere al massimo 40 caratteri." });
  }

  const result = await mutateDb((db) => {
    const duplicate = db.players.find(
      (p) =>
        p.user_id !== req.user.id &&
        p.nickname.toLowerCase() === nickname.toLowerCase()
    );
    if (duplicate) {
      return { error: "Questo nickname è già usato da un altro giocatore.", status: 409 };
    }

    let player = db.players.find((p) => p.user_id === req.user.id);
    if (player) {
      player.nickname = nickname;
      player.decks = decks;
      const existingLists = Array.isArray(player.deck_lists) ? player.deck_lists : [];
      player.deck_lists = decks.map((deckName, idx) => {
        const prev = existingLists[idx];
        return prev && prev.image_data
          ? { ...prev, deck_name: deckName }
          : { deck_name: deckName, image_data: null, uploaded_at: null };
      });
    } else {
      player = {
        id: crypto.randomUUID(),
        user_id: req.user.id,
        nickname,
        decks,
        deck_lists: decks.map((deckName) => ({
          deck_name: deckName,
          image_data: null,
          uploaded_at: null,
        })),
        created_at: new Date().toISOString(),
      };
      db.players.push(player);
    }

    // Keep duel nicknames synced
    if (db.calendar?.rounds) {
      for (const round of db.calendar.rounds) {
        for (const duel of round.duels) {
          if (duel.player1_id === player.id) duel.player1_nickname = player.nickname;
          if (duel.player2_id === player.id) duel.player2_nickname = player.nickname;
        }
      }
    }

    return { player };
  });

  if (result.error) {
    return res.status(result.status).json({ error: result.error });
  }
  return res.json(sanitizePlayer(result.player));
});

app.put("/api/me/deck-lists", requireAuth, async (req, res) => {
  const deckIndex = Number(req.body?.deck_index);
  const rawImage = req.body?.image_data;

  if (deckIndex !== 0 && deckIndex !== 1) {
    return res.status(400).json({ error: "Indice deck non valido." });
  }

  if (rawImage !== null && rawImage !== undefined) {
    if (typeof rawImage !== "string" || !rawImage.startsWith("data:image/")) {
      return res.status(400).json({ error: "Formato immagine non valido." });
    }
    if (rawImage.length > 2_200_000) {
      return res
        .status(400)
        .json({ error: "Immagine troppo grande. Riprova con una foto più leggera." });
    }
  }

  const result = await mutateDb((db) => {
    const player = db.players.find((p) => p.user_id === req.user.id);
    if (!player) {
      return {
        error: "Completa prima l'iscrizione alla lega nel tuo profilo.",
        status: 403,
      };
    }
    if (!player.decks[deckIndex]) {
      return {
        error: "Questo slot deck non è configurato nel tuo profilo.",
        status: 400,
      };
    }

    const existingLists = Array.isArray(player.deck_lists) ? player.deck_lists : [];
    player.deck_lists = player.decks.map((deckName, idx) => {
      if (idx === deckIndex) {
        return {
          deck_name: deckName,
          image_data: rawImage || null,
          uploaded_at: rawImage ? new Date().toISOString() : null,
        };
      }
      const prev = existingLists[idx];
      return prev
        ? { ...prev, deck_name: deckName }
        : { deck_name: deckName, image_data: null, uploaded_at: null };
    });

    return { deck_lists: player.deck_lists };
  });

  if (result.error) {
    return res.status(result.status).json({ error: result.error });
  }
  return res.json({ deck_lists: result.deck_lists });
});

app.get("/api/deck-archive", (req, res) => {
  const db = readDb();
  const pin = req.headers["x-admin-pin"];
  if (pin && safeEqualPin(pin, ADMIN_PIN)) {
    const entries = db.players.map((p) => {
      const lists = Array.isArray(p.deck_lists) ? p.deck_lists : [];
      return {
        player_id: p.id,
        nickname: p.nickname,
        decks: p.decks,
        unlocked: true,
        deck_lists: p.decks.map((deckName, idx) => {
          const item = lists[idx];
          return {
            deck_name: deckName,
            image_data: item?.image_data || null,
            uploaded_at: item?.uploaded_at || null,
          };
        }),
      };
    });
    return res.json({ role: "admin", entries });
  }

  const user = getBearerUser(req);
  if (!user) {
    return res
      .status(401)
      .json({ error: "Accedi come giocatore o sblocca l'area admin." });
  }

  const me = db.players.find((p) => p.user_id === user.id);
  if (!me) {
    return res.json({
      role: "player",
      registered: false,
      my_decks: [],
      opponents: [],
    });
  }

  const unlockedOpponentIds = new Set();
  for (const round of db.calendar?.rounds || []) {
    for (const duel of round.duels) {
      if (duel.status !== "completed" && duel.status !== "forfeit") continue;
      if (duel.player1_id === me.id) unlockedOpponentIds.add(duel.player2_id);
      if (duel.player2_id === me.id) unlockedOpponentIds.add(duel.player1_id);
    }
  }

  const myLists = Array.isArray(me.deck_lists) ? me.deck_lists : [];
  const myDecks = me.decks.map((deckName, idx) => ({
    deck_name: deckName,
    image_data: myLists[idx]?.image_data || null,
    uploaded_at: myLists[idx]?.uploaded_at || null,
  }));

  const opponents = db.players
    .filter((p) => p.id !== me.id)
    .map((p) => {
      const unlocked = unlockedOpponentIds.has(p.id);
      const lists = Array.isArray(p.deck_lists) ? p.deck_lists : [];
      return {
        player_id: p.id,
        nickname: p.nickname,
        decks: p.decks,
        unlocked,
        deck_lists: unlocked
          ? p.decks.map((deckName, idx) => ({
              deck_name: deckName,
              image_data: lists[idx]?.image_data || null,
              uploaded_at: lists[idx]?.uploaded_at || null,
            }))
          : [],
      };
    });

  return res.json({
    role: "player",
    registered: true,
    my_nickname: me.nickname,
    my_decks: myDecks,
    opponents,
  });
});

app.post("/api/duels/:id/report", requireAuth, async (req, res) => {
  const duelId = req.params.id;
  const winnerId = String(req.body?.winner_id || "");

  const result = await mutateDb((db) => {
    const player = db.players.find((p) => p.user_id === req.user.id);
    if (!player) {
      return { error: "Completa prima l'iscrizione alla lega nel tuo profilo.", status: 403 };
    }
    if (!db.calendar?.rounds) {
      return { error: "Calendario non trovato.", status: 404 };
    }

    let targetDuel = null;
    for (const round of db.calendar.rounds) {
      targetDuel = round.duels.find((d) => d.id === duelId);
      if (targetDuel) break;
    }
    if (!targetDuel) {
      return { error: "Duello non trovato.", status: 404 };
    }

    if (
      targetDuel.player1_id !== player.id &&
      targetDuel.player2_id !== player.id
    ) {
      return { error: "Puoi segnare solo i risultati dei tuoi duelli.", status: 403 };
    }

    if (targetDuel.status !== "pending") {
      return { error: "Questo duello ha già un risultato registrato.", status: 400 };
    }

    if (winnerId !== targetDuel.player1_id && winnerId !== targetDuel.player2_id) {
      return { error: "Vincitore non valido per questo duello.", status: 400 };
    }

    targetDuel.status = "completed";
    targetDuel.winner_id = winnerId;
    targetDuel.double_loss = false;
    targetDuel.completed_at = new Date().toISOString();
    targetDuel.reported_by_nickname = player.nickname;

    advanceScheduleIfRoundCompleted(db.calendar, targetDuel.round);

    return { duel: targetDuel };
  });

  if (result.error) {
    return res.status(result.status).json({ error: result.error });
  }
  return res.json(result.duel);
});

// Admin routes
app.post("/api/admin/verify", requireAdmin, (_req, res) => {
  res.json({ message: "PIN verificato." });
});

app.post("/api/admin/calendar", requireAdmin, async (req, res) => {
  const reset = Boolean(req.body?.reset);

  const result = await mutateDb((db) => {
    if (db.calendar?.generated && !reset) {
      return {
        error: "Il calendario è già stato generato. Usa Rigenera per sostituirlo.",
        status: 409,
      };
    }
    if (db.players.length < MIN_PLAYERS) {
      return {
        error: `Servono almeno ${MIN_PLAYERS} giocatori iscritti per generare il calendario (attuali: ${db.players.length}).`,
        status: 400,
      };
    }
    db.calendar = generateRoundRobinCalendar(db.players);
    return { calendar: buildCalendarView(db) };
  });

  if (result.error) {
    return res.status(result.status).json({ error: result.error });
  }
  return res.json(result.calendar);
});

app.delete("/api/admin/calendar", requireAdmin, async (_req, res) => {
  await mutateDb((db) => {
    db.calendar = null;
  });
  res.json({ message: "Calendario azzerato." });
});

app.post("/api/admin/duels/:id/decide", requireAdmin, async (req, res) => {
  const duelId = req.params.id;
  const outcome = String(req.body?.outcome || "");
  if (!["player1", "player2", "double_loss", "reset"].includes(outcome)) {
    return res.status(400).json({ error: "Esito non valido." });
  }

  const result = await mutateDb((db) => {
    if (!db.calendar?.rounds) {
      return { error: "Calendario non trovato.", status: 404 };
    }

    let duel = null;
    for (const round of db.calendar.rounds) {
      duel = round.duels.find((d) => d.id === duelId);
      if (duel) break;
    }
    if (!duel) {
      return { error: "Duello non trovato.", status: 404 };
    }

    const nowIso = new Date().toISOString();
    if (outcome === "reset") {
      duel.status = "pending";
      duel.winner_id = null;
      duel.double_loss = false;
      duel.completed_at = null;
      duel.reported_by_nickname = null;
    } else if (outcome === "double_loss") {
      duel.status = "forfeit";
      duel.winner_id = null;
      duel.double_loss = true;
      duel.completed_at = nowIso;
      duel.reported_by_nickname = "Admin";
    } else {
      duel.status = "forfeit";
      duel.winner_id = outcome === "player1" ? duel.player1_id : duel.player2_id;
      duel.double_loss = false;
      duel.completed_at = nowIso;
      duel.reported_by_nickname = "Admin";
    }

    if (outcome !== "reset") {
      advanceScheduleIfRoundCompleted(db.calendar, duel.round);
    }

    return { duel };
  });

  if (result.error) {
    return res.status(result.status).json({ error: result.error });
  }
  return res.json(result.duel);
});

app.delete("/api/admin/players/:id", requireAdmin, async (req, res) => {
  const playerId = req.params.id;

  const result = await mutateDb((db) => {
    if (db.calendar?.generated) {
      return {
        error: "Impossibile rimuovere un iscritto mentre il calendario è attivo. Azzera prima il calendario.",
        status: 400,
      };
    }
    const idx = db.players.findIndex((p) => p.id === playerId);
    if (idx === -1) {
      return { error: "Giocatore non trovato.", status: 404 };
    }
    db.players.splice(idx, 1);
    return { ok: true };
  });

  if (result.error) {
    return res.status(result.status).json({ error: result.error });
  }
  return res.json({ message: "Giocatore rimosso." });
});

// Serve built SPA in production
const distDir = path.resolve("./dist");
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get("*", (req, res, next) => {
    if (req.path.startsWith("/api/")) return next();
    res.sendFile(path.join(distDir, "index.html"));
  });
}

initStore()
  .then(() => {
    app.listen(PORT, "0.0.0.0", () => {
      console.log(`Lega Goat Rimini · LGR in ascolto su http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error("Errore inizializzazione storage:", err);
    process.exit(1);
  });
