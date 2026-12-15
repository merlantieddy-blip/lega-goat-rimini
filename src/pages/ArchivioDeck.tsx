import {
  Camera,
  FolderLock,
  Image as ImageIcon,
  Lock,
  Search,
  Shield,
  Trash2,
  Unlock,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { api, getStoredAdminPin } from "../lib/api";
import { compressDeckImage } from "../lib/image";
import type { DeckArchiveResponse } from "../types";

export function ArchivioDeck() {
  const { user, loading: authLoading } = useAuth();
  const adminPin = getStoredAdminPin();

  const [data, setData] = useState<DeckArchiveResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [uploadingIdx, setUploadingIdx] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [zoomed, setZoomed] = useState<{ title: string; src: string } | null>(
    null
  );

  const loadArchive = useCallback(async () => {
    if (!user && !adminPin) {
      setData(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await api.deckArchive(adminPin);
      setData(res);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Impossibile caricare l'archivio."
      );
    } finally {
      setLoading(false);
    }
  }, [user, adminPin]);

  useEffect(() => {
    if (!authLoading) {
      loadArchive();
    }
  }, [authLoading, loadArchive]);

  async function handleFileUpload(deckIndex: 0 | 1, file: File | undefined) {
    if (!file) return;
    setUploadingIdx(deckIndex);
    setError(null);
    try {
      const dataUrl = await compressDeckImage(file);
      await api.saveDeckListPhoto(deckIndex, dataUrl);
      await loadArchive();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Errore durante il caricamento."
      );
    } finally {
      setUploadingIdx(null);
    }
  }

  async function handleRemovePhoto(deckIndex: 0 | 1) {
    setUploadingIdx(deckIndex);
    setError(null);
    try {
      await api.saveDeckListPhoto(deckIndex, null);
      await loadArchive();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Errore durante la rimozione."
      );
    } finally {
      setUploadingIdx(null);
    }
  }

  const filteredAdminEntries = useMemo(() => {
    if (data?.role !== "admin") return [];
    const q = search.trim().toLowerCase();
    if (!q) return data.entries;
    return data.entries.filter((e) => e.nickname.toLowerCase().includes(q));
  }, [data, search]);

  if (authLoading || loading) {
    return (
      <div className="rounded-3xl border border-border bg-white p-10 text-center text-sm text-zinc-500">
        Caricamento Archivio Deck…
      </div>
    );
  }

  if (!user && !adminPin) {
    return (
      <div className="mx-auto max-w-lg rounded-3xl border border-border bg-white p-8 text-center shadow-xs animate-rise">
        <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-red-50 text-primary">
          <FolderLock className="size-6" />
        </span>
        <h1 className="mt-4 font-heading text-2xl font-black text-zinc-900">
          Archivio Deck
        </h1>
        <p className="mt-2 text-sm text-zinc-600">
          Carica la foto della tua lista deck. Ogni duellante può vedere la
          lista dell&apos;avversario solo dopo aver concluso il duello;
          l&apos;admin ha sempre accesso completo.
        </p>

        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <Link
            to="/sign-in"
            className="rounded-full bg-primary px-6 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-red-700"
          >
            Accedi come giocatore
          </Link>
          <Link
            to="/admin"
            className="inline-flex items-center justify-center gap-1.5 rounded-full border border-border bg-white px-6 py-2.5 text-sm font-bold text-zinc-800 transition hover:border-red-300 hover:text-primary"
          >
            <Shield className="size-4" />
            Area admin
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-rise">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.15em] text-primary">
            {data?.role === "admin"
              ? "Accesso Admin · Completo"
              : "Liste deck segrete"}
          </span>
          <h1 className="mt-1 font-heading text-3xl font-black tracking-tight text-zinc-900 sm:text-4xl">
            Archivio Deck
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            {data?.role === "admin"
              ? "Come admin puoi consultare in qualsiasi momento le liste caricate da tutti i giocatori."
              : "Carica la foto del tuo deck. La lista di un avversario si sblocca solo quando concludete il vostro duello."}
          </p>
        </div>

        {data?.role === "admin" && (
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cerca giocatore…"
              className="w-full rounded-full border border-input bg-white py-2 pr-4 pl-9 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-red-100"
            />
          </div>
        )}
      </div>

      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
          {error}
        </div>
      )}

      {data?.role === "admin" ? (
        filteredAdminEntries.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-white p-8 text-center text-sm text-zinc-500">
            Nessun giocatore trovato.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {filteredAdminEntries.map((entry) => (
              <div
                key={entry.player_id}
                className="rounded-3xl border border-border bg-white p-5 shadow-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-heading text-lg font-extrabold text-zinc-900">
                    {entry.nickname}
                  </h2>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                    <Unlock className="size-3" />
                    Admin
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {entry.deck_lists.map((deck, idx) => (
                    <div
                      key={`${entry.player_id}-${idx}`}
                      className="rounded-2xl border border-zinc-200 bg-zinc-50 p-3"
                    >
                      <span className="block truncate text-xs font-bold text-zinc-800">
                        {deck.deck_name}
                      </span>
                      {deck.image_data ? (
                        <button
                          type="button"
                          onClick={() =>
                            setZoomed({
                              title: `${entry.nickname} · ${deck.deck_name}`,
                              src: deck.image_data!,
                            })
                          }
                          className="mt-2 block w-full overflow-hidden rounded-xl border border-zinc-200 bg-white transition hover:opacity-90"
                        >
                          <img
                            src={deck.image_data}
                            alt={`Lista ${deck.deck_name} di ${entry.nickname}`}
                            className="h-40 w-full object-cover"
                          />
                        </button>
                      ) : (
                        <div className="mt-2 grid h-40 place-items-center rounded-xl border border-dashed border-zinc-300 bg-white text-center text-xs text-zinc-400">
                          Nessuna foto caricata
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )
      ) : data?.role === "player" && !data.registered ? (
        <div className="rounded-3xl border border-dashed border-border bg-white p-8 text-center">
          <p className="text-sm text-zinc-600">
            Completa prima la tua iscrizione nel profilo scegliendo nickname e
            deck.
          </p>
          <Link
            to="/profilo"
            className="mt-4 inline-flex rounded-full bg-primary px-5 py-2 text-sm font-bold text-white hover:bg-red-700"
          >
            Vai al profilo
          </Link>
        </div>
      ) : data?.role === "player" ? (
        <>
          {/* Player's own deck lists */}
          <section className="space-y-4">
            <h2 className="font-heading text-xl font-extrabold text-zinc-900">
              Le mie liste deck
            </h2>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {data.my_decks.map((deck, idx) => {
                const slot = idx as 0 | 1;
                const isBusy = uploadingIdx === slot;
                return (
                  <div
                    key={`${deck.deck_name}-${idx}`}
                    className="rounded-3xl border border-border bg-white p-5 shadow-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-primary">
                          Deck {idx + 1}
                        </span>
                        <h3 className="font-heading text-lg font-extrabold text-zinc-900">
                          {deck.deck_name}
                        </h3>
                      </div>

                      {deck.image_data && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleRemovePhoto(slot)}
                          title="Rimuovi foto"
                          className="grid size-8 place-items-center rounded-full text-zinc-400 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="size-4" />
                        </button>
                      )}
                    </div>

                    {deck.image_data ? (
                      <button
                        type="button"
                        onClick={() =>
                          setZoomed({
                            title: `${data.my_nickname || "Mio deck"} · ${deck.deck_name}`,
                            src: deck.image_data!,
                          })
                        }
                        className="mt-3 block w-full overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-50 transition hover:opacity-95"
                      >
                        <img
                          src={deck.image_data}
                          alt={`Lista ${deck.deck_name}`}
                          className="h-52 w-full object-cover"
                        />
                      </button>
                    ) : (
                      <div className="mt-3 grid h-52 place-items-center rounded-2xl border border-dashed border-zinc-300 bg-zinc-50 text-center text-xs text-zinc-500">
                        <div>
                          <ImageIcon className="mx-auto size-7 text-zinc-300" />
                          <span className="mt-1.5 block">
                            Nessuna foto caricata
                          </span>
                        </div>
                      </div>
                    )}

                    <label className="mt-4 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-bold text-white shadow-xs transition hover:bg-red-700">
                      <Camera className="size-4" />
                      <span>
                        {isBusy
                          ? "Caricamento..."
                          : deck.image_data
                            ? "Sostituisci foto"
                            : "Carica foto lista"}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        disabled={isBusy}
                        className="sr-only"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          e.target.value = "";
                          handleFileUpload(slot, file);
                        }}
                      />
                    </label>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Opponents' deck lists */}
          <section className="space-y-4">
            <h2 className="font-heading text-xl font-extrabold text-zinc-900">
              Liste degli avversari
            </h2>

            {data.opponents.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border bg-white p-8 text-center text-sm text-zinc-500">
                Nessun altro giocatore iscritto al momento.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {data.opponents.map((opp) => (
                  <div
                    key={opp.player_id}
                    className={`rounded-3xl border bg-white p-5 shadow-xs ${
                      opp.unlocked ? "border-emerald-200" : "border-border"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h3 className="font-heading text-lg font-extrabold text-zinc-900">
                          {opp.nickname}
                        </h3>
                        <p className="text-xs text-zinc-500">
                          {opp.decks.join(" · ")}
                        </p>
                      </div>

                      {opp.unlocked ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                          <Unlock className="size-3" />
                          Sbloccata
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-zinc-100 px-2.5 py-0.5 text-[11px] font-bold text-zinc-600">
                          <Lock className="size-3" />
                          Bloccata
                        </span>
                      )}
                    </div>

                    {!opp.unlocked ? (
                      <div className="mt-4 rounded-2xl border border-dashed border-zinc-200 bg-zinc-50 px-4 py-6 text-center text-xs text-zinc-500">
                        Concludi il duello contro{" "}
                        <strong>{opp.nickname}</strong> per sbloccare la foto
                        della sua lista.
                      </div>
                    ) : (
                      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                        {opp.deck_lists.map((deck, idx) => (
                          <div
                            key={`${opp.player_id}-${idx}`}
                            className="rounded-2xl border border-zinc-200 bg-zinc-50 p-3"
                          >
                            <span className="block truncate text-xs font-bold text-zinc-800">
                              {deck.deck_name}
                            </span>
                            {deck.image_data ? (
                              <button
                                type="button"
                                onClick={() =>
                                  setZoomed({
                                    title: `${opp.nickname} · ${deck.deck_name}`,
                                    src: deck.image_data!,
                                  })
                                }
                                className="mt-2 block w-full overflow-hidden rounded-xl border border-zinc-200 bg-white transition hover:opacity-90"
                              >
                                <img
                                  src={deck.image_data}
                                  alt={`Lista ${deck.deck_name} di ${opp.nickname}`}
                                  className="h-36 w-full object-cover"
                                />
                              </button>
                            ) : (
                              <div className="mt-2 grid h-36 place-items-center rounded-xl border border-dashed border-zinc-300 bg-white text-center text-xs text-zinc-400">
                                Foto non ancora caricata
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      ) : null}

      {/* Lightbox modal */}
      {zoomed && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-black/80 p-4 backdrop-blur-xs"
          onClick={() => setZoomed(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="relative max-h-[90vh] w-full max-w-3xl overflow-hidden rounded-3xl bg-zinc-950 p-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-2 flex items-center justify-between px-2 text-white">
              <span className="font-heading text-sm font-bold">
                {zoomed.title}
              </span>
              <button
                type="button"
                onClick={() => setZoomed(null)}
                className="grid size-8 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20"
                aria-label="Chiudi"
              >
                <X className="size-4" />
              </button>
            </div>
            <img
              src={zoomed.src}
              alt={zoomed.title}
              className="max-h-[78vh] w-full rounded-2xl object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}
