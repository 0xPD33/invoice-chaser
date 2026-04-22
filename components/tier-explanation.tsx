"use client";

import { useState } from "react";
import { ChevronDown, Info } from "lucide-react";
import { cn } from "@/lib/utils";
import { TIER_LABELS, type Tier } from "@/lib/escalation";

interface Props {
  tier: Tier;
  modifiers: string[];
  rationale: string;
}

export function TierExplanation({ tier, modifiers, rationale }: Props) {
  const [open, setOpen] = useState(false);

  return (
    <div className="flex justify-center">
      <div className="w-full max-w-[640px]">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className={cn(
            "btn-press group flex w-full items-center justify-between gap-3 rounded-full border border-line bg-paper-lift/60 px-4 py-2 text-left transition-colors duration-200 hover:bg-paper-lift",
          )}
        >
          <div className="flex items-center gap-2.5">
            <Info className="size-3.5 text-ink-muted transition-colors group-hover:text-ink" />
            <span className="text-[12.5px] text-ink">
              Why{" "}
              <span className={cn("font-medium", `tier-${tier}`)}>
                tier {tier} — {TIER_LABELS[tier]}
              </span>
            </span>
          </div>
          <ChevronDown
            className={cn(
              "size-3.5 text-ink-muted transition-transform duration-300",
              open && "rotate-180",
            )}
          />
        </button>

        <div
          className={cn("collapse-grid", open && "mt-2")}
          data-open={open ? "true" : "false"}
          aria-hidden={!open}
        >
          <div className="collapse-inner">
            <div className="rounded-2xl border border-line bg-paper-lift px-5 py-4 text-[13.5px] leading-relaxed text-ink">
              <p>{rationale}</p>
              {modifiers.length > 0 && (
                <div className="mt-4 border-t border-line pt-3">
                  <p className="postmark mb-2 text-ink-muted">
                    modifiers applied
                  </p>
                  <ul className="space-y-1.5">
                    {modifiers.map((m, i) => (
                      <li key={i} className="flex gap-2 text-[13px] text-ink/85">
                        <span className="text-terracotta">›</span>
                        <span>{m}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
