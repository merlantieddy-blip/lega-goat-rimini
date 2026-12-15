import { ArrowRight, Swords } from "lucide-react";
import { Link } from "react-router-dom";
import { DuelCard } from "../components/DuelCard";
import { LeaderboardTable } from "../components/LeaderboardTable";
import { useAuth } from "../context/AuthContext";
import { useLeague } from "../context/LeagueContext";

const HERO_IMAGE =
  "https://images.unsplash.com/photo-1708856034090-627677aea472?crop=entropy&cs=srgb&fm=jpg&q=80&w=1200";

export function Home() {
  const { player } = useAuth();
  const { leaderboard, calendar, serverOffsetMs, refreshAll } = useLeague();

  const totalRounds = calendar?.rounds.length || 0;
  const currentRound = calendar?.rounds.find(
    (r) => r.number === calendar.current_round
  );
  const allDuels = calendar?.rounds.flatMap((r) => r.duels) || [];
  const playedCount = allDuels.filter(
    (d) => d.status === "completed" || d.status === "forfeit"
  ).length;
  const playerCount = calendar?.player_count ?? leaderboard.length;

  return (
    <div className="space-y-8 animate-rise">
      {/* Top Hero + Current Round Grid */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="relative overflow-hidden rounded-3xl bg-red-700 p-6 text-white shadow-lg md:p-10 lg:col-span-8">
          <img
            src={HERO_IMAGE}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 hidden h-full w-1/2 object-cover opacity-25 mix-blend-luminosity md:block"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-red-700 via-red-700/95 to-red-700/40" />

          <div className="relative z-10 flex h-full flex-col justify-between gap-8">
            <div>
              <span className="inline-flex items-center rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.15em] text-red-50 ring-1 ring-white/20">
                Stagione 1 · Rimini
              </span>

              <h1 className="mt-4 font-heading text-4xl font-black leading-[1.02] tracking-tight sm:text-5xl">
                Lega Goat
                <br />
                Rimini
              </h1>

              <p className="mt-3 max-w-xl text-sm leading-relaxed text-red-50/90 sm:text-base">
                Iscriviti con il tuo nickname e fino a due deck. Girone
                all&apos;italiana: inserisci vittoria o sconfitta nei tuoi
                duelli e segui la classifica in tempo reale.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link
                  to="/profilo"
                  className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-bold text-red-700 shadow-sm transition hover:bg-red-50"
                >
                  {player ? "Il mio profilo" : "Iscriviti alla lega"}
                  <ArrowRight className="size-4" />
                </Link>

                <Link
                  to="/lifepoints"
                  className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-5 py-2.5 text-sm font-bold text-white backdrop-blur-sm transition hover:bg-white/20"
                >
                  <Swords className="size-4" />
                  Calcolatore LP
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-xl bg-white/10 px-4 py-3 ring-1 ring-white/15 backdrop-blur-sm">
                <span className="block text-[11px] font-semibold uppercase tracking-wider text-red-100">
                  Iscritti
                </span>
                <span className="mt-0.5 block font-mono text-2xl font-extrabold">
                  {playerCount}
                </span>
              </div>
              <div className="rounded-xl bg-white/10 px-4 py-3 ring-1 ring-white/15 backdrop-blur-sm">
                <span className="block text-[11px] font-semibold uppercase tracking-wider text-red-100">
                  Giornata
                </span>
                <span className="mt-0.5 block font-mono text-2xl font-extrabold">
                  {calendar?.generated
                    ? `${calendar.current_round}/${totalRounds}`
                    : "—"}
                </span>
              </div>
              <div className="rounded-xl bg-white/10 px-4 py-3 ring-1 ring-white/15 backdrop-blur-sm">
                <span className="block text-[11px] font-semibold uppercase tracking-wider text-red-100">
                  Giocati
                </span>
                <span className="mt-0.5 block font-mono text-2xl font-extrabold">
                  {playedCount}
                </span>
              </div>
            </div>
          </div>
        </div>

        <aside className="flex flex-col justify-between rounded-3xl border border-border bg-white p-6 shadow-xs lg:col-span-4">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-[0.15em] text-primary">
              Giornata in corso
            </span>

            {calendar?.generated && currentRound ? (
              <>
                <h2 className="mt-1 font-heading text-2xl font-extrabold text-zinc-900">
                  Giornata {currentRound.number}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-zinc-600">
                  Ogni giocatore può segnare vittoria o sconfitta nei propri
                  duelli. Quando tutti i match della giornata sono completati si
                  passa automaticamente alla successiva.
                </p>
                <div className="mt-4 rounded-2xl border border-zinc-200 bg-zinc-50 px-4 py-3 font-mono text-sm font-bold text-zinc-800">
                  {
                    currentRound.duels.filter(
                      (d) => d.status === "completed" || d.status === "forfeit"
                    ).length
                  }{" "}
                  / {currentRound.duels.length} duelli completati
                </div>
              </>
            ) : (
              <>
                <h2 className="mt-1 font-heading text-2xl font-extrabold text-zinc-900">
                  In attesa del sorteggio
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-zinc-600">
                  Il calendario verrà generato dall&apos;admin al raggiungimento
                  di almeno {calendar?.min_players ?? 4} iscritti.
                </p>
              </>
            )}
          </div>

          <div className="mt-6 rounded-2xl border border-red-100 bg-red-50 p-4">
            <span className="block text-[11px] font-bold uppercase tracking-wider text-red-900">
              Punteggio
            </span>
            <p className="mt-1 font-heading text-base font-extrabold text-primary">
              Vittoria +3 · Sconfitta -1
            </p>
          </div>
        </aside>
      </section>

      {/* Bottom Live Standings + Round Duels */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-2xl font-extrabold tracking-tight text-zinc-900">
              Classifica live
            </h2>
            <Link
              to="/classifica"
              className="inline-flex items-center gap-1 text-sm font-bold text-primary hover:underline"
            >
              Completa
              <ArrowRight className="size-4" />
            </Link>
          </div>

          <LeaderboardTable
            rows={leaderboard.slice(0, 5)}
            currentPlayerId={player?.id}
            compact
          />
        </div>

        <div className="space-y-4 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-2xl font-extrabold tracking-tight text-zinc-900">
              Duelli della giornata
            </h2>
            {calendar?.generated && (
              <Link
                to="/calendario"
                className="inline-flex items-center gap-1 text-sm font-bold text-primary hover:underline"
              >
                Tutti
                <ArrowRight className="size-4" />
              </Link>
            )}
          </div>

          {currentRound && currentRound.duels.length > 0 ? (
            <div className="space-y-3">
              {currentRound.duels.map((duel) => (
                <DuelCard
                  key={duel.id}
                  duel={duel}
                  currentPlayerId={player?.id}
                  serverOffsetMs={serverOffsetMs}
                  onReported={refreshAll}
                />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-border bg-white p-8 text-center text-sm text-zinc-500">
              Nessun duello in programma.
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
