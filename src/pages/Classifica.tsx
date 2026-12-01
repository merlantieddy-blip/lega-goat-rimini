import { Search } from "lucide-react";
import { useMemo, useState } from "react";
import { LeaderboardTable } from "../components/LeaderboardTable";
import { PlayerTierBadge } from "../components/PlayerTierBadge";
import { useAuth } from "../context/AuthContext";
import { useLeague } from "../context/LeagueContext";

export function Classifica() {
  const { player } = useAuth();
  const { leaderboard } = useLeague();
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return leaderboard;
    return leaderboard.filter((row) => row.nickname.toLowerCase().includes(q));
  }, [leaderboard, query]);

  return (
    <div className="space-y-6 animate-rise">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.15em] text-primary">
            Aggiornata in tempo reale
          </span>
          <h1 className="mt-1 font-heading text-3xl font-black tracking-tight text-zinc-900 sm:text-4xl">
            Classifica
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Classifica unica per giocatore · Vittoria +3 · Sconfitta -1 · G =
            giocate, V = vinte, S = perse
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-zinc-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cerca giocatore…"
            className="w-full rounded-full border border-input bg-white py-2 pr-4 pl-9 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-red-100"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-border bg-white px-4 py-3 text-xs">
        <span className="font-bold uppercase tracking-wider text-zinc-500">
          Titoli di fine stagione:
        </span>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-zinc-700">
            <strong className="font-mono text-zinc-900">1°–3°</strong>
            <PlayerTierBadge rank={1} />
          </span>
          <span className="inline-flex items-center gap-1.5 text-zinc-700">
            <strong className="font-mono text-zinc-900">4°–6°</strong>
            <PlayerTierBadge rank={4} />
          </span>
          <span className="inline-flex items-center gap-1.5 text-zinc-700">
            <strong className="font-mono text-zinc-900">7°+</strong>
            <PlayerTierBadge rank={7} />
          </span>
        </div>
      </div>

      <LeaderboardTable rows={filtered} currentPlayerId={player?.id} />
    </div>
  );
}
