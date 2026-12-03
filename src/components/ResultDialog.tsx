import { Trophy, X, XCircle } from "lucide-react";
import { useState } from "react";
import { api } from "../lib/api";
import type { Duel } from "../types";

interface ResultDialogProps {
  duel: Duel;
  currentPlayerId?: string | null;
  initialWinnerId?: string;
  onClose: () => void;
  onSaved: () => Promise<void>;
}

export function ResultDialog({
  duel,
  currentPlayerId,
  initialWinnerId,
  onClose,
  onSaved,
}: ResultDialogProps) {
  const [selectedWinner, setSelectedWinner] = useState<string>(
    initialWinnerId || currentPlayerId || duel.player1_id
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isP1 = currentPlayerId === duel.player1_id;
  const isP2 = currentPlayerId === duel.player2_id;
  const isParticipant = isP1 || isP2;

  const opponentId = isP1 ? duel.player2_id : duel.player1_id;
  const opponentName = isP1 ? duel.player2_nickname : duel.player1_nickname;
  const myName = isP1 ? duel.player1_nickname : duel.player2_nickname;

  async function handleConfirm() {
    setSubmitting(true);
    setError(null);
    try {
      await api.reportDuel(duel.id, selectedWinner);
      await onSaved();
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Impossibile salvare il risultato."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="result-dialog-title"
    >
      <div className="w-full max-w-md rounded-3xl border border-border bg-white p-6 shadow-xl animate-rise">
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-primary">
              Giornata {duel.round}
            </span>
            <h2
              id="result-dialog-title"
              className="mt-0.5 font-heading text-xl font-extrabold text-zinc-900"
            >
              {isParticipant ? "Com'è andato il duello?" : "Chi ha vinto?"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid size-8 place-items-center rounded-full text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
            aria-label="Chiudi"
          >
            <X className="size-4" />
          </button>
        </div>

        <p className="mt-2 text-sm text-zinc-600">
          Vittoria +3 punti · Sconfitta -1 punto. Il risultato aggiorna subito la
          classifica.
        </p>

        {isParticipant && currentPlayerId ? (
          <div className="mt-5 space-y-2.5">
            <button
              type="button"
              onClick={() => setSelectedWinner(currentPlayerId)}
              className={`flex w-full items-center justify-between rounded-2xl border px-4 py-3 text-left transition ${
                selectedWinner === currentPlayerId
                  ? "border-emerald-500 bg-emerald-50 text-emerald-950 ring-2 ring-emerald-200"
                  : "border-border bg-white text-zinc-800 hover:border-emerald-300 hover:bg-zinc-50"
              }`}
            >
              <div>
                <span className="block font-heading text-sm font-extrabold">
                  Vittoria (+3 punti)
                </span>
                <span className="text-xs text-zinc-600">
                  {myName} batte {opponentName}
                </span>
              </div>
              <Trophy
                className={`size-5 ${
                  selectedWinner === currentPlayerId
                    ? "text-emerald-600"
                    : "text-zinc-300"
                }`}
              />
            </button>

            <button
              type="button"
              onClick={() => setSelectedWinner(opponentId)}
              className={`flex w-full items-center justify-between rounded-2xl border px-4 py-3 text-left transition ${
                selectedWinner === opponentId
                  ? "border-primary bg-red-50 text-red-950 ring-2 ring-red-200"
                  : "border-border bg-white text-zinc-800 hover:border-red-200 hover:bg-zinc-50"
              }`}
            >
              <div>
                <span className="block font-heading text-sm font-extrabold">
                  Sconfitta (-1 punto)
                </span>
                <span className="text-xs text-zinc-600">
                  Vince {opponentName}
                </span>
              </div>
              <XCircle
                className={`size-5 ${
                  selectedWinner === opponentId
                    ? "text-primary"
                    : "text-zinc-300"
                }`}
              />
            </button>
          </div>
        ) : (
          <div className="mt-5 space-y-2.5">
            {[
              { id: duel.player1_id, name: duel.player1_nickname },
              { id: duel.player2_id, name: duel.player2_nickname },
            ].map((option) => {
              const active = selectedWinner === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setSelectedWinner(option.id)}
                  className={`flex w-full items-center justify-between rounded-2xl border px-4 py-3 text-left font-semibold transition ${
                    active
                      ? "border-primary bg-red-50 text-red-900 ring-2 ring-red-200"
                      : "border-border bg-white text-zinc-800 hover:border-red-200 hover:bg-zinc-50"
                  }`}
                >
                  <span>{option.name}</span>
                  {active && <Trophy className="size-4 text-primary" />}
                </button>
              );
            })}
          </div>
        )}

        {error && (
          <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
            {error}
          </p>
        )}

        <div className="mt-6 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="rounded-xl border border-border px-4 py-2 text-sm font-semibold text-zinc-700 hover:bg-zinc-50"
          >
            Annulla
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={submitting}
            className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-red-700 disabled:opacity-60"
          >
            {submitting ? "Salvataggio..." : "Conferma risultato"}
          </button>
        </div>
      </div>
    </div>
  );
}
