import { CalendarDays, Check } from "lucide-react";
import { useEffect, useState } from "react";
import { DuelCard } from "../components/DuelCard";
import { useAuth } from "../context/AuthContext";
import { useLeague } from "../context/LeagueContext";

function formatItalianDate(iso: string) {
  return new Intl.DateTimeFormat("it-IT", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function Calendario() {
  const { player } = useAuth();
  const { calendar, serverOffsetMs, refreshAll } = useLeague();
  const [selectedRound, setSelectedRound] = useState<number>(1);
  const [onlyMine, setOnlyMine] = useState(false);

  useEffect(() => {
    if (calendar?.current_round) {
      setSelectedRound(calendar.current_round);
    }
  }, [calendar?.current_round]);

  const activeRound =
    calendar?.rounds.find((r) => r.number === selectedRound) ||
    calendar?.rounds[0];

  const visibleDuels =
    activeRound?.duels.filter((duel) => {
      if (!onlyMine || !player) return true;
      return duel.player1_id === player.id || duel.player2_id === player.id;
    }) || [];

  return (
    <div className="space-y-6 animate-rise">
      <div>
        <span className="text-xs font-bold uppercase tracking-[0.15em] text-primary">
          Girone all&apos;italiana · 7 giorni per giornata
        </span>
        <h1 className="mt-1 font-heading text-3xl font-black tracking-tight text-zinc-900 sm:text-4xl">
          Calendario
        </h1>
      </div>

      {!calendar?.generated ? (
        <div className="rounded-3xl border border-dashed border-border bg-white p-10 text-center">
          <CalendarDays className="mx-auto size-10 text-zinc-300" />
          <h2 className="mt-3 font-heading text-xl font-extrabold text-zinc-900">
            Calendario non ancora generato
          </h2>
          <p className="mt-1 text-sm text-zinc-600">
            Iscritti: {calendar?.player_count ?? 0} / minimo{" "}
            {calendar?.min_players ?? 4}. Il sorteggio lo fa l&apos;admin.
          </p>
        </div>
      ) : (
        <>
          {/* Round selector pills */}
          <div className="flex gap-2 overflow-x-auto pb-1">
            {calendar.rounds.map((round) => {
              const active = round.number === activeRound?.number;
              const isCurrent = round.number === calendar.current_round;
              const allDone =
                round.duels.length > 0 &&
                round.duels.every(
                  (d) => d.status === "completed" || d.status === "forfeit"
                );
              return (
                <button
                  key={round.number}
                  type="button"
                  onClick={() => setSelectedRound(round.number)}
                  className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-sm font-bold transition ${
                    active
                      ? "border-primary bg-primary text-white shadow-xs"
                      : "border-border bg-white text-zinc-700 hover:border-red-300 hover:text-primary"
                  }`}
                >
                  {isCurrent && (
                    <span
                      className={`size-2 rounded-full ${
                        active ? "bg-white" : "bg-primary"
                      }`}
                    />
                  )}
                  <span>Giornata {round.number}</span>
                  {allDone && <Check className="size-3.5" />}
                </button>
              );
            })}
          </div>

          {activeRound && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-white px-4 py-3 text-sm">
                <span className="font-medium text-zinc-700">
                  Dal <strong>{formatItalianDate(activeRound.starts_at)}</strong>{" "}
                  al <strong>{formatItalianDate(activeRound.deadline)}</strong>
                </span>

                {player && (
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-zinc-700 select-none">
                    <input
                      type="checkbox"
                      checked={onlyMine}
                      onChange={(e) => setOnlyMine(e.target.checked)}
                      className="size-4 rounded border-zinc-300 accent-primary"
                    />
                    Solo i miei duelli
                  </label>
                )}
              </div>

              {visibleDuels.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-border bg-white p-8 text-center text-sm text-zinc-500">
                  Nessun duello trovato per questa selezione.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {visibleDuels.map((duel) => (
                    <DuelCard
                      key={duel.id}
                      duel={duel}
                      currentPlayerId={player?.id}
                      serverOffsetMs={serverOffsetMs}
                      onReported={refreshAll}
                    />
                  ))}
                </div>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}
