import { Clock } from "lucide-react";
import { useEffect, useState } from "react";

interface CountdownProps {
  deadline: string;
  serverOffsetMs?: number;
  compact?: boolean;
}

function formatRemaining(ms: number) {
  if (ms <= 0) return { expired: true, text: "Scaduto" };
  const totalSec = Math.floor(ms / 1000);
  const hours = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return {
    expired: false,
    urgent: hours < 6,
    text: `${hours}h ${pad(mins)}m ${pad(secs)}s`,
  };
}

export function Countdown({
  deadline,
  serverOffsetMs = 0,
  compact = false,
}: CountdownProps) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const targetMs = new Date(deadline).getTime();
  const remaining = targetMs - (now + serverOffsetMs);
  const state = formatRemaining(remaining);

  if (compact) {
    return (
      <span
        className={`inline-flex items-center gap-1 font-mono text-xs font-semibold ${
          state.expired
            ? "text-red-600"
            : state.urgent
              ? "text-amber-600"
              : "text-zinc-500"
        }`}
      >
        <Clock className="size-3.5" />
        {state.text}
      </span>
    );
  }

  return (
    <div
      className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 font-mono text-lg font-extrabold tracking-tight ${
        state.expired
          ? "border-red-200 bg-red-50 text-red-700"
          : state.urgent
            ? "animate-pulse-warn border-red-300 bg-red-50 text-red-700"
            : "border-zinc-200 bg-zinc-50 text-zinc-900"
      }`}
    >
      <Clock className="size-4 text-primary" />
      <span>{state.text}</span>
    </div>
  );
}
