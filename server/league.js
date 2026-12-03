import crypto from "node:crypto";

export const MIN_PLAYERS = 4;
export const ROUND_DURATION_MS = 7 * 24 * 60 * 60 * 1000;
export const WIN_POINTS = 3;
export const LOSS_POINTS = -1;

function shuffle(items) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = crypto.randomInt(0, i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Generates a randomized round-robin (circle method) schedule with 48h rounds.
 */
export function generateRoundRobinCalendar(players, nowDate = new Date()) {
  const participants = shuffle(players);
  if (participants.length % 2 === 1) {
    participants.push(null); // bye
  }

  const totalSlots = participants.length;
  const totalRounds = totalSlots - 1;
  const half = totalSlots / 2;
  const baseMs = nowDate.getTime();
  const rotation = [...participants];
  const rounds = [];

  for (let roundIdx = 0; roundIdx < totalRounds; roundIdx += 1) {
    const startsAt = new Date(baseMs + roundIdx * ROUND_DURATION_MS).toISOString();
    const deadline = new Date(baseMs + (roundIdx + 1) * ROUND_DURATION_MS).toISOString();
    const duels = [];

    for (let i = 0; i < half; i += 1) {
      const a = rotation[i];
      const b = rotation[totalSlots - 1 - i];
      if (!a || !b) continue;

      const swapHome = roundIdx % 2 === 1 && i === 0;
      const p1 = swapHome ? b : a;
      const p2 = swapHome ? a : b;

      duels.push({
        id: crypto.randomUUID(),
        round: roundIdx + 1,
        player1_id: p1.id,
        player1_nickname: p1.nickname,
        player2_id: p2.id,
        player2_nickname: p2.nickname,
        status: "pending",
        winner_id: null,
        double_loss: false,
        starts_at: startsAt,
        deadline,
        completed_at: null,
        reported_by_nickname: null,
      });
    }

    rounds.push({
      number: roundIdx + 1,
      starts_at: startsAt,
      deadline,
      duels,
    });

    // Fix index 0 and rotate remaining elements clockwise
    const last = rotation.pop();
    rotation.splice(1, 0, last);
  }

  return {
    generated: true,
    generated_at: nowDate.toISOString(),
    rounds,
  };
}

/**
 * Computes live duel status (turning past-deadline pending duels into "expired")
 * and current_round without mutating persisted data.
 */
export function buildCalendarView(db, nowDate = new Date()) {
  const nowIso = nowDate.toISOString();
  const nowMs = nowDate.getTime();
  const playerMap = new Map(db.players.map((p) => [p.id, p]));

  if (!db.calendar || !Array.isArray(db.calendar.rounds) || db.calendar.rounds.length === 0) {
    return {
      generated: false,
      generated_at: null,
      now: nowIso,
      min_players: MIN_PLAYERS,
      player_count: db.players.length,
      current_round: 0,
      rounds: [],
    };
  }

  const rounds = db.calendar.rounds.map((round) => ({
    ...round,
    duels: round.duels.map((duel) => {
      const p1 = playerMap.get(duel.player1_id);
      const p2 = playerMap.get(duel.player2_id);
      const isPastDeadline = nowMs > new Date(duel.deadline).getTime();
      const effectiveStatus =
        duel.status === "pending" && isPastDeadline ? "expired" : duel.status;

      return {
        ...duel,
        player1_nickname: p1 ? p1.nickname : duel.player1_nickname,
        player2_nickname: p2 ? p2.nickname : duel.player2_nickname,
        status: effectiveStatus,
      };
    }),
  }));

  let currentRound = rounds[rounds.length - 1].number;
  for (const r of rounds) {
    const allFinished =
      r.duels.length > 0 &&
      r.duels.every((d) => d.status === "completed" || d.status === "forfeit");
    if (allFinished) continue;

    const startMs = new Date(r.starts_at).getTime();
    const endMs = new Date(r.deadline).getTime();
    if ((nowMs >= startMs && nowMs <= endMs) || nowMs < startMs) {
      currentRound = r.number;
      break;
    }
    currentRound = r.number;
    break;
  }

  return {
    generated: true,
    generated_at: db.calendar.generated_at,
    now: nowIso,
    min_players: MIN_PLAYERS,
    player_count: db.players.length,
    current_round: currentRound,
    rounds,
  };
}

/**
 * If all duels in `roundNumber` are finished before the next round starts,
 * immediately start the next round at `nowDate` and shift subsequent rounds.
 */
export function advanceScheduleIfRoundCompleted(
  calendar,
  roundNumber,
  nowDate = new Date()
) {
  if (!calendar?.rounds) return false;
  const idx = calendar.rounds.findIndex((r) => r.number === roundNumber);
  if (idx === -1 || idx >= calendar.rounds.length - 1) return false;

  const current = calendar.rounds[idx];
  const allFinished =
    current.duels.length > 0 &&
    current.duels.every(
      (d) => d.status === "completed" || d.status === "forfeit"
    );
  if (!allFinished) return false;

  const nowMs = nowDate.getTime();
  const nextRound = calendar.rounds[idx + 1];
  const nextStartsMs = new Date(nextRound.starts_at).getTime();
  if (nowMs >= nextStartsMs) return false;

  const nowIso = nowDate.toISOString();
  if (nowMs < new Date(current.deadline).getTime()) {
    current.deadline = nowIso;
    for (const d of current.duels) {
      if (nowMs < new Date(d.deadline).getTime()) {
        d.deadline = nowIso;
      }
    }
  }

  for (let j = idx + 1; j < calendar.rounds.length; j += 1) {
    const offset = j - (idx + 1);
    const startsAt = new Date(nowMs + offset * ROUND_DURATION_MS).toISOString();
    const deadline = new Date(
      nowMs + (offset + 1) * ROUND_DURATION_MS
    ).toISOString();
    const r = calendar.rounds[j];
    r.starts_at = startsAt;
    r.deadline = deadline;
    for (const d of r.duels) {
      d.starts_at = startsAt;
      d.deadline = deadline;
    }
  }

  return true;
}

export function buildLeaderboard(db) {
  const stats = new Map();
  for (const player of db.players) {
    stats.set(player.id, {
      player_id: player.id,
      nickname: player.nickname,
      decks: player.decks,
      played: 0,
      wins: 0,
      losses: 0,
      points: 0,
    });
  }

  const rounds = db.calendar?.rounds || [];
  for (const round of rounds) {
    for (const duel of round.duels) {
      if (duel.status !== "completed" && duel.status !== "forfeit") continue;
      const p1 = stats.get(duel.player1_id);
      const p2 = stats.get(duel.player2_id);

      if (duel.double_loss) {
        if (p1) {
          p1.played += 1;
          p1.losses += 1;
          p1.points += LOSS_POINTS;
        }
        if (p2) {
          p2.played += 1;
          p2.losses += 1;
          p2.points += LOSS_POINTS;
        }
        continue;
      }

      if (duel.winner_id === duel.player1_id) {
        if (p1) {
          p1.played += 1;
          p1.wins += 1;
          p1.points += WIN_POINTS;
        }
        if (p2) {
          p2.played += 1;
          p2.losses += 1;
          p2.points += LOSS_POINTS;
        }
      } else if (duel.winner_id === duel.player2_id) {
        if (p2) {
          p2.played += 1;
          p2.wins += 1;
          p2.points += WIN_POINTS;
        }
        if (p1) {
          p1.played += 1;
          p1.losses += 1;
          p1.points += LOSS_POINTS;
        }
      }
    }
  }

  const sorted = [...stats.values()].sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.wins !== a.wins) return b.wins - a.wins;
    if (a.losses !== b.losses) return a.losses - b.losses;
    return a.nickname.localeCompare(b.nickname, "it");
  });

  return sorted.map((row, idx) => ({
    rank: idx + 1,
    ...row,
  }));
}
