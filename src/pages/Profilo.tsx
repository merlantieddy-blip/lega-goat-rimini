import { CheckCircle2, Swords, UserPlus } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { DuelCard } from "../components/DuelCard";
import { PlayerTierBadge } from "../components/PlayerTierBadge";
import { useAuth } from "../context/AuthContext";
import { useLeague } from "../context/LeagueContext";
import { api } from "../lib/api";

const GOAT_ARCHETYPES = [
  "Goat Control",
  "Chaos Control",
  "Chaos Turbo",
  "Warrior Toolbox",
  "Burn",
  "Reasoning Gate",
  "Zombie",
  "Beast Beatdown",
  "Clown Control",
  "Empty Jar",
  "Monarch Control",
  "Dark World",
];

export function Profilo() {
  const { user, player, loading, setPlayer } = useAuth();
  const { leaderboard, calendar, serverOffsetMs, refreshAll } = useLeague();

  const [nickname, setNickname] = useState("");
  const [deck1, setDeck1] = useState("");
  const [deck2, setDeck2] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  useEffect(() => {
    if (player) {
      setNickname(player.nickname);
      setDeck1(player.decks[0] || "");
      setDeck2(player.decks[1] || "");
    } else {
      setNickname("");
      setDeck1("");
      setDeck2("");
    }
  }, [player]);

  if (loading) {
    return (
      <div className="rounded-3xl border border-border bg-white p-10 text-center text-sm text-zinc-500">
        Caricamento profilo…
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-lg rounded-3xl border border-border bg-white p-8 text-center shadow-xs animate-rise">
        <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-red-50 text-primary">
          <UserPlus className="size-6" />
        </span>
        <h1 className="mt-4 font-heading text-2xl font-black text-zinc-900">
          Entra nella lega
        </h1>
        <p className="mt-2 text-sm text-zinc-600">
          Crea un account con email e password, poi scegli il nickname e fino a
          due deck.
        </p>

        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <Link
            to="/sign-up"
            className="rounded-full bg-primary px-6 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-red-700"
          >
            Registrati
          </Link>
          <Link
            to="/sign-in"
            className="rounded-full border border-border bg-white px-6 py-2.5 text-sm font-bold text-zinc-800 transition hover:border-red-300 hover:text-primary"
          >
            Ho già un account
          </Link>
        </div>
      </div>
    );
  }

  const myRow = player
    ? leaderboard.find((r) => r.player_id === player.id)
    : undefined;

  const myDuels =
    player && calendar?.generated
      ? calendar.rounds
          .flatMap((r) => r.duels)
          .filter(
            (d) => d.player1_id === player.id || d.player2_id === player.id
          )
      : [];

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSavedNotice(null);

    const decks = [deck1.trim(), deck2.trim()].filter(Boolean);
    try {
      const updated = await api.saveProfile(nickname.trim(), decks);
      setPlayer(updated);
      await refreshAll();
      setSavedNotice(
        player
          ? "Modifiche salvate con successo."
          : "Iscrizione completata! Ora sei in classifica."
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Impossibile salvare il profilo."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-8 animate-rise">
      {player ? (
        <section className="rounded-3xl border border-border bg-white p-6 shadow-xs">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-[0.15em] text-primary">
                Giocatore iscritto
              </span>
              <div className="mt-1 flex flex-wrap items-center gap-2.5">
                <h1 className="font-heading text-3xl font-black text-zinc-900">
                  {player.nickname}
                </h1>
                {myRow && <PlayerTierBadge rank={myRow.rank} />}
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {player.decks.map((d) => (
                  <span
                    key={d}
                    className="rounded-full border border-red-200 bg-secondary px-3 py-0.5 text-xs font-bold text-secondary-foreground"
                  >
                    {d}
                  </span>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-4 gap-2.5 text-center">
              {[
                { label: "Posizione", value: myRow ? `#${myRow.rank}` : "—" },
                { label: "Punti", value: myRow ? myRow.points : 0 },
                { label: "Vinte", value: myRow ? myRow.wins : 0 },
                { label: "Perse", value: myRow ? myRow.losses : 0 },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-2xl border border-border bg-zinc-50 px-3.5 py-2.5"
                >
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                    {stat.label}
                  </span>
                  <span className="mt-0.5 block font-mono text-lg font-extrabold text-zinc-900">
                    {stat.value}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>
      ) : (
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.15em] text-primary">
            Nuovo giocatore
          </span>
          <h1 className="mt-1 font-heading text-3xl font-black text-zinc-900">
            Iscriviti alla LGR
          </h1>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-3xl border border-border bg-white p-6 shadow-xs lg:col-span-5">
          <h2 className="font-heading text-xl font-extrabold text-zinc-900">
            {player ? "Modifica profilo e deck" : "Dati giocatore"}
          </h2>

          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <div>
              <label
                htmlFor="profile-nickname"
                className="block text-xs font-bold uppercase tracking-wider text-zinc-600"
              >
                Nickname *
              </label>
              <input
                id="profile-nickname"
                type="text"
                required
                minLength={2}
                maxLength={24}
                placeholder="Es. KaibaAdriatico"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-input bg-white px-3.5 py-2.5 text-sm font-medium outline-none transition focus:border-primary focus:ring-2 focus:ring-red-100"
              />
            </div>

            <div>
              <label
                htmlFor="profile-deck1"
                className="block text-xs font-bold uppercase tracking-wider text-zinc-600"
              >
                Deck 1 *
              </label>
              <input
                id="profile-deck1"
                type="text"
                list="goat-archetypes"
                required
                maxLength={40}
                placeholder="Es. Goat Control"
                value={deck1}
                onChange={(e) => setDeck1(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-input bg-white px-3.5 py-2.5 text-sm font-medium outline-none transition focus:border-primary focus:ring-2 focus:ring-red-100"
              />
            </div>

            <div>
              <label
                htmlFor="profile-deck2"
                className="block text-xs font-bold uppercase tracking-wider text-zinc-600"
              >
                Deck 2 (facoltativo)
              </label>
              <input
                id="profile-deck2"
                type="text"
                list="goat-archetypes"
                maxLength={40}
                placeholder="Es. Chaos Turbo"
                value={deck2}
                onChange={(e) => setDeck2(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-input bg-white px-3.5 py-2.5 text-sm font-medium outline-none transition focus:border-primary focus:ring-2 focus:ring-red-100"
              />
            </div>

            <datalist id="goat-archetypes">
              {GOAT_ARCHETYPES.map((arch) => (
                <option key={arch} value={arch} />
              ))}
            </datalist>

            <p className="text-xs text-zinc-500">
              Massimo due deck per profilo. La classifica è unica per giocatore,
              qualunque deck usi.
            </p>

            {error && (
              <p className="rounded-xl bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700">
                {error}
              </p>
            )}
            {savedNotice && (
              <p className="flex items-center gap-2 rounded-xl bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-700">
                <CheckCircle2 className="size-4 shrink-0" />
                {savedNotice}
              </p>
            )}

            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-red-700 disabled:opacity-60"
            >
              {saving
                ? "Salvataggio..."
                : player
                  ? "Salva modifiche"
                  : "Iscriviti alla lega"}
            </button>

            {player && (
              <Link
                to="/archivio-deck"
                className="block w-full rounded-full border border-red-200 bg-red-50 px-5 py-2.5 text-center text-sm font-bold text-primary transition hover:bg-red-100"
              >
                Carica foto lista nell&apos;Archivio Deck →
              </Link>
            )}
          </form>
        </section>

        <section className="space-y-4 lg:col-span-7">
          <div className="flex items-center gap-2">
            <Swords className="size-5 text-primary" />
            <h2 className="font-heading text-xl font-extrabold text-zinc-900">
              I miei duelli
            </h2>
          </div>

          {!player ? (
            <div className="rounded-2xl border border-dashed border-border bg-white p-8 text-center text-sm text-zinc-500">
              Completa il modulo qui accanto per iscriverti alla lega e vedere
              i tuoi duelli.
            </div>
          ) : !calendar?.generated ? (
            <div className="rounded-2xl border border-dashed border-border bg-white p-8 text-center text-sm text-zinc-500">
              Il calendario non è ancora stato generato dall&apos;admin.
            </div>
          ) : myDuels.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-white p-8 text-center text-sm text-zinc-500">
              Nessun duello assegnato nel calendario attuale.
            </div>
          ) : (
            <div className="space-y-3">
              {myDuels.map((duel) => (
                <DuelCard
                  key={duel.id}
                  duel={duel}
                  currentPlayerId={player.id}
                  serverOffsetMs={serverOffsetMs}
                  onReported={refreshAll}
                />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
