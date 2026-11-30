import { Coins, Dices, RotateCcw } from "lucide-react";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";

const STORAGE_KEY = "lgr_lp_state";
const STARTING_LP = 8000;
const PRESET_DELTAS = [-1000, -500, -100, -50, 50, 100, 500, 1000];

interface PlayerPanelState {
  name: string;
  lp: number;
}

interface LpState {
  p1: PlayerPanelState;
  p2: PlayerPanelState;
  log: string[];
}

function defaultState(p1Name = "Giocatore 1", p2Name = "Giocatore 2"): LpState {
  return {
    p1: { name: p1Name, lp: STARTING_LP },
    p2: { name: p2Name, lp: STARTING_LP },
    log: [],
  };
}

function loadInitialState(p1Param: string | null, p2Param: string | null): LpState {
  if (p1Param || p2Param) {
    return defaultState(p1Param || "Giocatore 1", p2Param || "Giocatore 2");
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as LpState;
      if (parsed?.p1 && parsed?.p2 && Array.isArray(parsed.log)) {
        return parsed;
      }
    }
  } catch {
    // ignore storage errors
  }
  return defaultState();
}

export function LifePoints() {
  const [searchParams] = useSearchParams();
  const p1Param = searchParams.get("p1");
  const p2Param = searchParams.get("p2");

  const [state, setState] = useState<LpState>(() =>
    loadInitialState(p1Param, p2Param)
  );
  const [customVal, setCustomVal] = useState<{ p1: string; p2: string }>({
    p1: "",
    p2: "",
  });
  const [anim, setAnim] = useState<{
    p1: "dmg" | "heal" | null;
    p2: "dmg" | "heal" | null;
  }>({ p1: null, p2: null });
  const [coinResult, setCoinResult] = useState<{
    label: string;
    key: number;
  } | null>(null);
  const [diceResult, setDiceResult] = useState<number | null>(null);

  useEffect(() => {
    if (p1Param || p2Param) {
      setState(defaultState(p1Param || "Giocatore 1", p2Param || "Giocatore 2"));
    }
  }, [p1Param, p2Param]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage errors
    }
  }, [state]);

  function triggerAnim(side: "p1" | "p2", kind: "dmg" | "heal") {
    setAnim((prev) => ({ ...prev, [side]: kind }));
    setTimeout(() => {
      setAnim((prev) => ({ ...prev, [side]: null }));
    }, 520);
  }

  function applyDelta(side: "p1" | "p2", delta: number, labelPrefix?: string) {
    if (!Number.isFinite(delta) || delta === 0) return;
    setState((prev) => {
      const current = prev[side];
      const nextLp = Math.max(0, current.lp + delta);
      const time = new Date().toLocaleTimeString("it-IT", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });
      const sign = delta > 0 ? `+${delta}` : `${delta}`;
      const note = labelPrefix
        ? `[${time}] ${current.name}: ${labelPrefix} (${current.lp} → ${nextLp})`
        : `[${time}] ${current.name}: ${sign} LP (${current.lp} → ${nextLp})`;
      return {
        ...prev,
        [side]: { ...current, lp: nextLp },
        log: [note, ...prev.log].slice(0, 40),
      };
    });
    triggerAnim(side, delta < 0 ? "dmg" : "heal");
  }

  function halveLp(side: "p1" | "p2") {
    const current = state[side];
    if (current.lp <= 0) return;
    const nextLp = Math.ceil(current.lp / 2);
    const delta = nextLp - current.lp;
    applyDelta(side, delta, "½ LP");
  }

  function handleCustom(side: "p1" | "p2", mode: "dmg" | "heal") {
    const parsed = Number.parseInt(customVal[side], 10);
    if (!Number.isFinite(parsed) || parsed <= 0) return;
    applyDelta(side, mode === "dmg" ? -parsed : parsed);
    setCustomVal((prev) => ({ ...prev, [side]: "" }));
  }

  function flipCoin() {
    const outcome = Math.random() < 0.5 ? "Testa" : "Croce";
    setCoinResult((prev) => ({ label: outcome, key: (prev?.key || 0) + 1 }));
    setState((prev) => ({
      ...prev,
      log: [`Moneta: ${outcome}`, ...prev.log].slice(0, 40),
    }));
  }

  function rollDice() {
    const value = Math.floor(Math.random() * 6) + 1;
    setDiceResult(value);
    setState((prev) => ({
      ...prev,
      log: [`Dado: ${value}`, ...prev.log].slice(0, 40),
    }));
  }

  function resetDuel() {
    setState((prev) => ({
      p1: { ...prev.p1, lp: STARTING_LP },
      p2: { ...prev.p2, lp: STARTING_LP },
      log: ["Nuovo duello iniziato (8000 LP)", ...prev.log].slice(0, 40),
    }));
  }

  return (
    <div className="space-y-6 animate-rise">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.15em] text-primary">
            Duello · 8000 LP
          </span>
          <h1 className="mt-1 font-heading text-3xl font-black tracking-tight text-zinc-900 sm:text-4xl">
            Life Points
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={flipCoin}
            className="inline-flex items-center gap-2 rounded-full border border-border bg-white px-4 py-2 text-sm font-bold text-zinc-800 shadow-xs transition hover:border-red-300 hover:text-primary"
          >
            <Coins
              key={coinResult?.key || 0}
              className={`size-4 text-amber-500 ${coinResult ? "animate-spin-coin" : ""}`}
            />
            Moneta{coinResult ? `: ${coinResult.label}` : ""}
          </button>

          <button
            type="button"
            onClick={rollDice}
            className="inline-flex items-center gap-2 rounded-full border border-border bg-white px-4 py-2 text-sm font-bold text-zinc-800 shadow-xs transition hover:border-red-300 hover:text-primary"
          >
            <Dices className="size-4 text-primary" />
            Dado{diceResult ? `: ${diceResult}` : ""}
          </button>

          <button
            type="button"
            onClick={resetDuel}
            className="inline-flex items-center gap-2 rounded-full bg-zinc-900 px-4 py-2 text-sm font-bold text-white shadow-xs transition hover:bg-zinc-800"
          >
            <RotateCcw className="size-4" />
            Nuovo duello
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {(["p1", "p2"] as const).map((side) => {
          const panel = state[side];
          const ringClass =
            side === "p1" ? "ring-2 ring-red-500/40" : "ring-2 ring-sky-500/40";
          const animClass =
            anim[side] === "dmg"
              ? "animate-lp-flash"
              : anim[side] === "heal"
                ? "animate-lp-heal"
                : "";
          const zeroed = panel.lp === 0;

          return (
            <div
              key={side}
              className={`rounded-3xl bg-zinc-950 p-6 text-white shadow-lg ${ringClass}`}
            >
              <input
                type="text"
                value={panel.name}
                maxLength={24}
                aria-label={side === "p1" ? "Nome giocatore 1" : "Nome giocatore 2"}
                onChange={(e) =>
                  setState((prev) => ({
                    ...prev,
                    [side]: { ...prev[side], name: e.target.value },
                  }))
                }
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2 font-heading text-base font-bold text-white outline-none focus:border-red-400"
              />

              <div className="my-6 text-center">
                <div
                  className={`font-mono text-6xl font-extrabold tracking-tight sm:text-7xl md:text-8xl ${
                    zeroed ? "text-red-500" : "text-yellow-300"
                  } ${animClass}`}
                >
                  {panel.lp}
                </div>
                {zeroed && (
                  <span className="mt-1 inline-block rounded-full bg-red-500/20 px-3 py-0.5 text-xs font-bold text-red-400">
                    LP azzerati!
                  </span>
                )}
              </div>

              <div className="grid grid-cols-4 gap-2">
                {PRESET_DELTAS.map((delta) => (
                  <button
                    key={delta}
                    type="button"
                    onClick={() => applyDelta(side, delta)}
                    className={`rounded-xl py-2 font-mono text-xs font-bold transition ${
                      delta < 0
                        ? "bg-red-950/70 text-red-200 hover:bg-red-900"
                        : "bg-emerald-950/70 text-emerald-200 hover:bg-emerald-900"
                    }`}
                  >
                    {delta > 0 ? `+${delta}` : delta}
                  </button>
                ))}
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <input
                  type="number"
                  min={1}
                  inputMode="numeric"
                  placeholder="Valore"
                  value={customVal[side]}
                  onChange={(e) =>
                    setCustomVal((prev) => ({ ...prev, [side]: e.target.value }))
                  }
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleCustom(side, "dmg");
                  }}
                  className="min-w-0 flex-1 rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2 font-mono text-sm text-white outline-none focus:border-red-400"
                />
                <button
                  type="button"
                  onClick={() => handleCustom(side, "dmg")}
                  className="rounded-xl bg-red-600 px-3.5 py-2 text-sm font-bold text-white transition hover:bg-red-500"
                >
                  Danno
                </button>
                <button
                  type="button"
                  onClick={() => handleCustom(side, "heal")}
                  className="rounded-xl bg-emerald-600 px-3.5 py-2 text-sm font-bold text-white transition hover:bg-emerald-500"
                >
                  Cura
                </button>
                <button
                  type="button"
                  onClick={() => halveLp(side)}
                  title="Dimezza LP"
                  className="rounded-xl border border-zinc-700 bg-zinc-800 px-3.5 py-2 font-mono text-sm font-bold text-zinc-100 transition hover:bg-zinc-700"
                >
                  ½
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <section className="rounded-3xl border border-border bg-white p-6 shadow-xs">
        <h2 className="font-heading text-lg font-extrabold text-zinc-900">
          Registro del duello
        </h2>
        {state.log.length === 0 ? (
          <p className="mt-2 text-sm text-zinc-500">Nessuna azione ancora.</p>
        ) : (
          <ul className="mt-3 max-h-56 space-y-1.5 overflow-y-auto font-mono text-xs text-zinc-600">
            {state.log.map((entry, idx) => (
              <li
                key={`${idx}-${entry}`}
                className="rounded-lg bg-zinc-50 px-3 py-1.5"
              >
                {entry}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
