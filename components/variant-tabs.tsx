"use client";

import { cn } from "@/lib/utils";

interface Props {
  active: "recommended" | "softer" | "firmer";
  onChange: (v: "recommended" | "softer" | "firmer") => void;
  hasSofter: boolean;
  hasFirmer: boolean;
  softerTier: number;
  firmerTier: number | null;
  currentTier: number;
  softerTradeoff?: string;
  firmerTradeoff?: string;
}

export function VariantTabs({
  active,
  onChange,
  hasSofter,
  hasFirmer,
  softerTier,
  firmerTier,
  currentTier,
  softerTradeoff,
  firmerTradeoff,
}: Props) {
  const currentTradeoff =
    active === "softer"
      ? softerTradeoff
      : active === "firmer"
        ? firmerTradeoff
        : null;

  return (
    <div className="flex flex-col items-start gap-2">
      <div className="flex items-center gap-1.5 px-1">
        <span className="postmark text-ink-muted">tone</span>
        <span className="h-px w-6 bg-line" />
        <span className="text-[11px] italic text-ink-muted">
          swap the draft for
        </span>
      </div>

      <div className="inline-flex items-center gap-1 rounded-full border border-line bg-paper-lift p-1">
        <Pill
          active={active === "softer"}
          disabled={!hasSofter}
          onClick={() => onChange("softer")}
          label={
            hasSofter ? (
              <>
                <span>Softer</span>
                <span className="postmark ml-1.5 opacity-60">T{softerTier}</span>
              </>
            ) : (
              <span className="text-ink-muted">Softer unavailable</span>
            )
          }
        />
        <Pill
          active={active === "recommended"}
          onClick={() => onChange("recommended")}
          label={
            <>
              <span>Recommended</span>
              <span className="postmark ml-1.5 opacity-60">T{currentTier}</span>
            </>
          }
          accent
        />
        <Pill
          active={active === "firmer"}
          disabled={!hasFirmer}
          onClick={() => onChange("firmer")}
          label={
            hasFirmer ? (
              <>
                <span>Firmer</span>
                <span className="postmark ml-1.5 opacity-60">
                  T{firmerTier}
                </span>
              </>
            ) : (
              <span className="text-ink-muted">Already firmest</span>
            )
          }
        />
      </div>

      {currentTradeoff && (
        <div className="max-w-[88%] rounded-2xl border-l-2 border-l-terracotta bg-paper-lift/60 px-4 py-2.5 text-[13px] italic text-ink">
          <span className="postmark not-italic text-terracotta">trade-off · </span>
          {currentTradeoff}
        </div>
      )}
    </div>
  );
}

function Pill({
  active,
  onClick,
  label,
  disabled,
  accent,
}: {
  active: boolean;
  onClick: () => void;
  label: React.ReactNode;
  disabled?: boolean;
  accent?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "rounded-full px-3.5 py-1.5 text-[12.5px] font-medium transition-all",
        active
          ? accent
            ? "bg-ink text-paper shadow-[inset_0_-1px_0_rgba(0,0,0,0.2)]"
            : "bg-ink text-paper"
          : "text-ink-muted hover:text-ink",
        disabled && "cursor-not-allowed opacity-50 hover:text-ink-muted",
      )}
    >
      {label}
    </button>
  );
}
