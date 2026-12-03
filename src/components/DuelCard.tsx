import { Crown, Swords } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import type { Duel } from "../types";
import { Countdown } from "./Countdown";
import { ResultDialog } from "./ResultDialog";

interface DuelCardProps {
  duel: Duel;
  currentPlayerId?: string | null;
  serverOffsetMs?: number;
  onReported?: () => Promise<void>;
}

const STATUS_BADGE: Record<Duel["status"], { label: string; className: string }> = {
  pending: {
    label: "Da giocare",
    className: "bg-amber-50 text-amber-800 border-amber-200",
  },
  expired: {
    label: "Scaduto · decide l'admin",
    className: "bg-red-50 text-red-700 border-red-200",
  },
  completed: {
    label: "Completato",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  forfeit: {
    label: "A tavolino",
    className: "bg-zinc-900 text-white border-zinc-900",
  },
};

export function DuelCard({
  duel,
  currentPlayerId,
  serverOffsetMs = 0,
  onReported,
}: DuelCardProps) {
  const [dialogWinnerId, setDialogWinnerId] = useState<string | null>(null);

  const isMine =
    Boolean(currentPlayerId) &&
    (duel.player1_id === currentPlayerId || duel.player2_id === currentPlayerId);
  const opponentId =
    currentPlayerId === duel.player1_id ? duel.player2_id : duel.player1_id;
  const badge = STATUS_BADGE[duel.status];
  const isFinished = duel.status === "completed" || duel.status === "forfeit";

  const p1Won = isFinished && !duel.double_loss && duel.winner_id === duel.player1_id;
  const p2Won = isFinished && !duel.double_loss && duel.winner_id === duel.player2_id;
  const p1Lost = isFinished && (duel.double_loss || p2Won);
  const p2Lost = isFinished && (duel.double_loss || p1Won);

  const lpUrl = `/lifepoints?p1=${encodeURIComponent(duel.player1_nickname)}&p2=${encodeURIComponent(duel.player2_nickname)}`;

  return (
    <>
      <div className="rounded-2xl border border-border bg-white p-4 shadow-xs transition duration-200 hover:-translate-y-0.5 hover:border-red-300 hover:shadow-md">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-[11px] font-bold text-zinc-700">
              Giornata {duel.round}
            </span>
            {isMine && (
              <span className="rounded-full bg-red-50 px-2.5 py-0.5 text-[11px] font-bold text-primary">
                Il tuo duello
              </span>
            )}
          </div>
          <span
            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${badge.className}`}
          >
            {badge.label}
          </span>
        </div>

        <div className="mt-3.5 flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              {p1Won && <Crown className="size-4 shrink-0 text-primary" />}
              <span
                className={`truncate font-heading text-base font-bold ${
                  p1Won
                    ? "text-primary"
                    : p1Lost
                      ? "text-zinc-400 line-through"
                      : "text-zinc-900"
                }`}
              >
                {duel.player1_nickname}
              </span>
            </div>
          </div>

          <span className="shrink-0 rounded-lg bg-zinc-100 px-2 py-0.5 font-mono text-[11px] font-bold text-zinc-500">
            VS
          </span>

          <div className="min-w-0 flex-1 text-right">
            <div className="flex items-center justify-end gap-1.5">
              <span
                className={`truncate font-heading text-base font-bold ${
                  p2Won
                    ? "text-primary"
                    : p2Lost
                      ? "text-zinc-400 line-through"
                      : "text-zinc-900"
                }`}
              >
                {duel.player2_nickname}
              </span>
              {p2Won && <Crown className="size-4 shrink-0 text-primary" />}
            </div>
          </div>
        </div>

        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 pt-3">
          <div className="text-xs text-zinc-500">
            {duel.status === "pending" && (
              <Countdown
                deadline={duel.deadline}
                serverOffsetMs={serverOffsetMs}
                compact
              />
            )}
            {duel.status === "expired" && (
              <span className="font-medium text-red-600">
                Settimana scaduta senza risultato
              </span>
            )}
            {duel.status === "completed" && (
              <span>
                Risultato segnato da{" "}
                <strong className="text-zinc-700">
                  {duel.reported_by_nickname || "giocatore"}
                </strong>
              </span>
            )}
            {duel.status === "forfeit" && duel.double_loss && (
              <span>Sconfitta per entrambi (decisione admin)</span>
            )}
            {duel.status === "forfeit" && !duel.double_loss && (
              <span>Vittoria a tavolino assegnata dall'admin</span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {duel.status === "pending" && (
              <Link
                to={lpUrl}
                className="inline-flex items-center gap-1 rounded-lg border border-border bg-white px-2.5 py-1 text-xs font-semibold text-zinc-700 transition hover:border-red-300 hover:text-primary"
              >
                <Swords className="size-3.5" />
                LP
              </Link>
            )}

            {isMine && duel.status === "pending" && onReported && currentPlayerId && (
              <>
                <button
                  type="button"
                  onClick={() => setDialogWinnerId(currentPlayerId)}
                  className="rounded-lg bg-emerald-600 px-3 py-1 text-xs font-semibold text-white shadow-xs transition hover:bg-emerald-700"
                >
                  Vittoria
                </button>
                <button
                  type="button"
                  onClick={() => setDialogWinnerId(opponentId)}
                  className="rounded-lg border border-red-200 bg-red-50 px-3 py-1 text-xs font-semibold text-primary transition hover:bg-red-100"
                >
                  Sconfitta
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {dialogWinnerId && onReported && (
        <ResultDialog
          duel={duel}
          currentPlayerId={currentPlayerId}
          initialWinnerId={dialogWinnerId}
          onClose={() => setDialogWinnerId(null)}
          onSaved={onReported}
        />
      )}
    </>
  );
}
