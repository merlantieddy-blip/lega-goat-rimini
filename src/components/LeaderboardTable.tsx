import type { LeaderboardRow } from "../types";
import { PlayerTierBadge } from "./PlayerTierBadge";

interface LeaderboardTableProps {
  rows: LeaderboardRow[];
  currentPlayerId?: string | null;
  compact?: boolean;
}

function RankBadge({ rank }: { rank: number }) {
  if (rank === 1) {
    return (
      <span className="inline-grid size-6 place-items-center rounded-full bg-amber-400 font-mono text-xs font-extrabold text-zinc-950">
        1
      </span>
    );
  }
  if (rank === 2) {
    return (
      <span className="inline-grid size-6 place-items-center rounded-full bg-zinc-300 font-mono text-xs font-extrabold text-zinc-900">
        2
      </span>
    );
  }
  if (rank === 3) {
    return (
      <span className="inline-grid size-6 place-items-center rounded-full bg-orange-300 font-mono text-xs font-extrabold text-zinc-900">
        3
      </span>
    );
  }
  return (
    <span className="inline-grid size-6 place-items-center font-mono text-xs font-bold text-zinc-500">
      {rank}
    </span>
  );
}

export function LeaderboardTable({
  rows,
  currentPlayerId,
  compact = false,
}: LeaderboardTableProps) {
  if (rows.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-border bg-white p-8 text-center text-sm text-zinc-500">
        Ancora nessun iscritto. Sii il primo!
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-3xl border border-border bg-white shadow-xs">
      <table className="w-full border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-border bg-zinc-50/70 text-[11px] font-bold uppercase tracking-wider text-zinc-500">
            <th className="w-12 px-4 py-3 text-center">#</th>
            <th className="px-4 py-3">Giocatore</th>
            {!compact && <th className="hidden px-3 py-3 text-center sm:table-cell">G</th>}
            <th className="px-3 py-3 text-center">V</th>
            <th className="px-3 py-3 text-center">S</th>
            <th className="px-4 py-3 text-right">Punti</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-100">
          {rows.map((row) => {
            const isMe = Boolean(currentPlayerId) && row.player_id === currentPlayerId;
            return (
              <tr
                key={row.player_id}
                className={`transition ${isMe ? "bg-red-50/90" : "hover:bg-zinc-50/70"}`}
              >
                <td className="px-4 py-3 text-center">
                  <RankBadge rank={row.rank} />
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-zinc-900">
                      {row.nickname}
                    </span>
                    <PlayerTierBadge rank={row.rank} compact={compact} />
                    {isMe && (
                      <span className="rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-white">
                        Tu
                      </span>
                    )}
                  </div>
                  {!compact && row.decks.length > 0 && (
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      {row.decks.map((deck) => (
                        <span
                          key={deck}
                          className="rounded-full border border-red-200 bg-secondary px-2 py-0.5 text-[11px] font-semibold text-secondary-foreground"
                        >
                          {deck}
                        </span>
                      ))}
                    </div>
                  )}
                </td>
                {!compact && (
                  <td className="hidden px-3 py-3 text-center font-mono text-zinc-600 sm:table-cell">
                    {row.played}
                  </td>
                )}
                <td className="px-3 py-3 text-center font-mono font-semibold text-emerald-700">
                  {row.wins}
                </td>
                <td className="px-3 py-3 text-center font-mono font-semibold text-red-600">
                  {row.losses}
                </td>
                <td className="px-4 py-3 text-right font-mono text-base font-extrabold text-zinc-900">
                  {row.points}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
