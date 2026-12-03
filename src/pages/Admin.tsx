import {
  AlertTriangle,
  Lock,
  LogOut,
  MoreVertical,
  RefreshCw,
  Shuffle,
  Trash2,
  Users,
} from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useLeague } from "../context/LeagueContext";
import { api, getStoredAdminPin, setStoredAdminPin } from "../lib/api";
import type { Duel, Player } from "../types";

export function Admin() {
  const { calendar, refreshAll } = useLeague();
  const [pin, setPin] = useState(() => getStoredAdminPin() || "");
  const [unlocked, setUnlocked] = useState(false);
  const [checking, setChecking] = useState(() => Boolean(getStoredAdminPin()));
  const [pinError, setPinError] = useState<string | null>(null);

  const [players, setPlayers] = useState<Player[]>([]);
  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const [actionErr, setActionErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  const loadPlayers = useCallback(async () => {
    try {
      const list = await api.players();
      setPlayers(list);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    const saved = getStoredAdminPin();
    if (!saved) {
      setChecking(false);
      return;
    }
    api
      .adminVerify(saved)
      .then(() => {
        setUnlocked(true);
        loadPlayers();
      })
      .catch(() => {
        setStoredAdminPin(null);
        setPin("");
      })
      .finally(() => setChecking(false));
  }, [loadPlayers]);

  async function handleUnlock(e: FormEvent) {
    e.preventDefault();
    setPinError(null);
    setBusy(true);
    try {
      await api.adminVerify(pin);
      setStoredAdminPin(pin);
      setUnlocked(true);
      await Promise.all([loadPlayers(), refreshAll()]);
    } catch (err) {
      setPinError(err instanceof Error ? err.message : "PIN non valido.");
    } finally {
      setBusy(false);
    }
  }

  function handleLock() {
    setStoredAdminPin(null);
    setPin("");
    setUnlocked(false);
  }

  async function runAdminAction(fn: () => Promise<void>, successText: string) {
    setBusy(true);
    setActionMsg(null);
    setActionErr(null);
    try {
      await fn();
      await Promise.all([refreshAll(), loadPlayers()]);
      setActionMsg(successText);
    } catch (err) {
      setActionErr(
        err instanceof Error ? err.message : "Operazione non riuscita."
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleGenerate(reset: boolean) {
    if (
      reset &&
      !window.confirm(
        "Rigenerare il calendario cancellerà tutti i risultati attuali. Continuare?"
      )
    ) {
      return;
    }
    await runAdminAction(async () => {
      await api.adminGenerateCalendar(pin, reset);
    }, reset ? "Calendario rigenerato." : "Calendario generato!");
  }

  async function handleClear() {
    if (
      !window.confirm(
        "Azzerare il calendario eliminerà tutte le giornate e i risultati. Continuare?"
      )
    ) {
      return;
    }
    await runAdminAction(async () => {
      await api.adminClearCalendar(pin);
    }, "Calendario azzerato.");
  }

  async function handleDecide(
    duel: Duel,
    outcome: "player1" | "player2" | "double_loss" | "reset"
  ) {
    setOpenMenuId(null);
    await runAdminAction(async () => {
      await api.adminDecideDuel(pin, duel.id, outcome);
    }, "Decisione salvata.");
  }

  async function handleDeletePlayer(player: Player) {
    if (!window.confirm(`Rimuovere ${player.nickname} dagli iscritti?`)) {
      return;
    }
    await runAdminAction(async () => {
      await api.adminDeletePlayer(pin, player.id);
    }, `${player.nickname} rimosso.`);
  }

  if (checking) {
    return (
      <div className="rounded-3xl border border-border bg-white p-10 text-center text-sm text-zinc-500">
        Verifica sessione admin…
      </div>
    );
  }

  if (!unlocked) {
    return (
      <div className="mx-auto max-w-md rounded-3xl border border-red-200 bg-rose-50/70 p-8 shadow-xs animate-rise">
        <div className="flex items-center gap-3">
          <span className="grid size-11 place-items-center rounded-2xl bg-primary text-white">
            <Lock className="size-5" />
          </span>
          <div>
            <h1 className="font-heading text-2xl font-black text-zinc-900">
              Area admin
            </h1>
            <p className="text-sm text-zinc-600">
              Inserisci il PIN per gestire la lega.
            </p>
          </div>
        </div>

        <form onSubmit={handleUnlock} className="mt-6 space-y-4">
          <input
            type="password"
            inputMode="numeric"
            required
            placeholder="PIN"
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            className="w-full rounded-xl border border-red-200 bg-white px-4 py-2.5 font-mono text-base tracking-widest outline-none focus:border-primary focus:ring-2 focus:ring-red-100"
          />

          {pinError && (
            <p className="rounded-xl bg-red-100 px-3.5 py-2 text-xs font-semibold text-red-800">
              {pinError}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-red-700 disabled:opacity-60"
          >
            {busy ? "Verifica..." : "Sblocca"}
          </button>
        </form>
      </div>
    );
  }

  const allDuels = calendar?.rounds.flatMap((r) => r.duels) || [];
  const expiredDuels = allDuels.filter((d) => d.status === "expired");
  const minPlayers = calendar?.min_players ?? 4;

  return (
    <div className="space-y-8 animate-rise">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.15em] text-primary">
            Gestione lega
          </span>
          <h1 className="mt-1 font-heading text-3xl font-black text-zinc-900">
            Console admin
          </h1>
        </div>

        <button
          type="button"
          onClick={handleLock}
          className="inline-flex items-center gap-2 rounded-full border border-border bg-white px-4 py-2 text-sm font-bold text-zinc-700 hover:border-red-300 hover:text-primary"
        >
          <LogOut className="size-4" />
          Esci
        </button>
      </div>

      {(actionMsg || actionErr) && (
        <div
          className={`rounded-2xl border px-4 py-3 text-sm font-semibold ${
            actionErr
              ? "border-red-200 bg-red-50 text-red-700"
              : "border-emerald-200 bg-emerald-50 text-emerald-700"
          }`}
        >
          {actionErr || actionMsg}
        </div>
      )}

      {/* Sorteggio */}
      <section className="rounded-3xl bg-red-700 p-6 text-white shadow-md">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.15em] text-red-100">
              Sorteggio
            </span>
            <h2 className="mt-1 font-heading text-2xl font-black">
              {calendar?.generated
                ? "Calendario attivo"
                : "Genera il calendario"}
            </h2>
            <p className="mt-1 text-sm text-red-100">
              Iscritti attuali: <strong>{players.length}</strong> (minimo{" "}
              {minPlayers}) · Giornate da 7 giorni ciascuna.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {!calendar?.generated ? (
              <button
                type="button"
                disabled={busy || players.length < minPlayers}
                onClick={() => handleGenerate(false)}
                className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-bold text-red-700 shadow-xs transition hover:bg-red-50 disabled:opacity-50"
              >
                <Shuffle className="size-4" />
                Genera il calendario
              </button>
            ) : (
              <>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleGenerate(true)}
                  className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-bold text-red-700 shadow-xs transition hover:bg-red-50 disabled:opacity-50"
                >
                  <RefreshCw className="size-4" />
                  Rigenera
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleClear}
                  className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-4 py-2 text-sm font-bold text-white transition hover:bg-white/20 disabled:opacity-50"
                >
                  <Trash2 className="size-4" />
                  Azzera
                </button>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Expired duels */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <AlertTriangle className="size-5 text-primary" />
          <h2 className="font-heading text-xl font-extrabold text-zinc-900">
            Duelli scaduti (7 giorni) · da decidere
          </h2>
        </div>

        {expiredDuels.length === 0 ? (
          <div className="rounded-2xl border border-border bg-white p-6 text-sm text-zinc-600">
            Nessun duello scaduto. 👍
          </div>
        ) : (
          <div className="space-y-3">
            {expiredDuels.map((duel) => (
              <div
                key={duel.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-red-200 bg-white p-4 shadow-xs"
              >
                <div>
                  <span className="text-[11px] font-bold uppercase text-primary">
                    Giornata {duel.round}
                  </span>
                  <p className="font-heading text-base font-bold text-zinc-900">
                    {duel.player1_nickname} vs {duel.player2_nickname}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleDecide(duel, "player1")}
                    className="rounded-xl bg-primary px-3 py-1.5 text-xs font-bold text-white hover:bg-red-700"
                  >
                    Vince {duel.player1_nickname}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleDecide(duel, "player2")}
                    className="rounded-xl bg-primary px-3 py-1.5 text-xs font-bold text-white hover:bg-red-700"
                  >
                    Vince {duel.player2_nickname}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleDecide(duel, "double_loss")}
                    className="rounded-xl bg-zinc-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-zinc-800"
                  >
                    Sconfitta per entrambi
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* All duels */}
      {calendar?.generated && (
        <section className="space-y-4">
          <h2 className="font-heading text-xl font-extrabold text-zinc-900">
            Tutti i duelli
          </h2>

          <div className="divide-y divide-zinc-100 rounded-3xl border border-border bg-white shadow-xs">
            {allDuels.map((duel) => (
              <div
                key={duel.id}
                className="relative flex items-center justify-between gap-4 px-5 py-3.5"
              >
                <div className="min-w-0">
                  <span className="text-[11px] font-bold uppercase text-zinc-400">
                    Giornata {duel.round} · {duel.status}
                  </span>
                  <p className="truncate font-semibold text-zinc-900">
                    {duel.player1_nickname} vs {duel.player2_nickname}
                    {duel.double_loss && (
                      <span className="ml-2 text-xs text-red-600">
                        (Sconfitta per entrambi)
                      </span>
                    )}
                    {!duel.double_loss && duel.winner_id && (
                      <span className="ml-2 text-xs text-primary">
                        (Vince{" "}
                        {duel.winner_id === duel.player1_id
                          ? duel.player1_nickname
                          : duel.player2_nickname}
                        )
                      </span>
                    )}
                  </p>
                </div>

                <div className="relative">
                  <button
                    type="button"
                    aria-label="Azioni duello"
                    onClick={() =>
                      setOpenMenuId(openMenuId === duel.id ? null : duel.id)
                    }
                    className="grid size-8 place-items-center rounded-full text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
                  >
                    <MoreVertical className="size-4" />
                  </button>

                  {openMenuId === duel.id && (
                    <div className="absolute right-0 z-20 mt-1 w-52 rounded-2xl border border-border bg-white p-1.5 shadow-lg">
                      <button
                        type="button"
                        onClick={() => handleDecide(duel, "player1")}
                        className="block w-full rounded-xl px-3 py-2 text-left text-xs font-semibold text-zinc-800 hover:bg-red-50 hover:text-primary"
                      >
                        Vince {duel.player1_nickname}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDecide(duel, "player2")}
                        className="block w-full rounded-xl px-3 py-2 text-left text-xs font-semibold text-zinc-800 hover:bg-red-50 hover:text-primary"
                      >
                        Vince {duel.player2_nickname}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDecide(duel, "double_loss")}
                        className="block w-full rounded-xl px-3 py-2 text-left text-xs font-semibold text-zinc-800 hover:bg-red-50 hover:text-primary"
                      >
                        Sconfitta per entrambi
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDecide(duel, "reset")}
                        className="block w-full rounded-xl px-3 py-2 text-left text-xs font-semibold text-red-600 hover:bg-red-50"
                      >
                        Annulla risultato
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Players list */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Users className="size-5 text-primary" />
          <h2 className="font-heading text-xl font-extrabold text-zinc-900">
            Iscritti ({players.length})
          </h2>
        </div>

        {players.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-white p-6 text-sm text-zinc-500">
            Nessun giocatore iscritto al momento.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {players.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-white p-4 shadow-xs"
              >
                <div className="min-w-0">
                  <p className="truncate font-heading font-bold text-zinc-900">
                    {p.nickname}
                  </p>
                  <p className="truncate text-xs text-zinc-500">
                    {p.decks.join(" · ")}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={busy || Boolean(calendar?.generated)}
                  title={
                    calendar?.generated
                      ? "Azzera prima il calendario per rimuovere giocatori"
                      : "Rimuovi iscritto"
                  }
                  onClick={() => handleDeletePlayer(p)}
                  className="grid size-8 shrink-0 place-items-center rounded-full text-zinc-400 transition hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
