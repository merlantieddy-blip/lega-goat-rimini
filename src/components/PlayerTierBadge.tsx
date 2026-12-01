import { Award, Shield } from "lucide-react";

export type TierId = "leggendario" | "lodevole" | "occasionale";

export interface PlayerTier {
  id: TierId;
  title: string;
  rangeLabel: string;
}

export function getPlayerTier(rank: number): PlayerTier {
  if (rank >= 1 && rank <= 3) {
    return {
      id: "leggendario",
      title: "Duellante Leggendario",
      rangeLabel: "1° – 3° posto",
    };
  }
  if (rank >= 4 && rank <= 6) {
    return {
      id: "lodevole",
      title: "Duellante Lodevole",
      rangeLabel: "4° – 6° posto",
    };
  }
  return {
    id: "occasionale",
    title: "Duellante Occasionale",
    rangeLabel: "Dal 7° posto",
  };
}

function DiamondEmblem({ className = "size-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M6 3h12l4 6-10 12L2 9l4-6z"
        fill="url(#lgr-diamond-grad)"
        stroke="#0284c7"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M2 9h20M8.5 3L6 9l6 12 6-12-2.5-6"
        stroke="#e0f2fe"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <defs>
        <linearGradient
          id="lgr-diamond-grad"
          x1="2"
          y1="3"
          x2="22"
          y2="21"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#e0f2fe" />
          <stop offset="45%" stopColor="#38bdf8" />
          <stop offset="100%" stopColor="#0284c7" />
        </linearGradient>
      </defs>
    </svg>
  );
}

interface PlayerTierBadgeProps {
  rank: number;
  compact?: boolean;
}

export function PlayerTierBadge({
  rank,
  compact = false,
}: PlayerTierBadgeProps) {
  const tier = getPlayerTier(rank);

  if (tier.id === "leggendario") {
    return (
      <span
        title={`${tier.title} (${tier.rangeLabel})`}
        className="inline-flex items-center gap-1.5 rounded-full border border-sky-300 bg-gradient-to-r from-sky-50 via-cyan-50 to-sky-100 px-2.5 py-0.5 text-[11px] font-extrabold text-sky-900 shadow-2xs"
      >
        <DiamondEmblem className="size-3.5 shrink-0" />
        {!compact && <span>{tier.title}</span>}
      </span>
    );
  }

  if (tier.id === "lodevole") {
    return (
      <span
        title={`${tier.title} (${tier.rangeLabel})`}
        className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-900"
      >
        <Award className="size-3.5 shrink-0 text-amber-600" />
        {!compact && <span>{tier.title}</span>}
      </span>
    );
  }

  return (
    <span
      title={`${tier.title} (${tier.rangeLabel})`}
      className="inline-flex items-center gap-1 rounded-full border border-zinc-300 bg-zinc-100 px-2.5 py-0.5 text-[11px] font-semibold text-zinc-700"
    >
      <Shield className="size-3 shrink-0 text-zinc-500" />
      {!compact && <span>{tier.title}</span>}
    </span>
  );
}
