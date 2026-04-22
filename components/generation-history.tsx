"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { DraftResult } from "@/components/draft-result";
import { TIER_LABELS, type Tier } from "@/lib/escalation";
import type { ChatGeneration, ExtractedSituation } from "@/lib/schema";

interface Props {
  generations: ChatGeneration[];
  busy: boolean;
  onRegenerate: (override: Partial<ExtractedSituation>) => void;
}

export function GenerationHistory({ generations, busy, onRegenerate }: Props) {
  if (generations.length === 0) return null;

  return (
    <div className="space-y-4">
      {generations.map((gen, i) => (
        <GenerationItem
          key={gen.id}
          gen={gen}
          defaultOpen={i === 0}
          busy={busy}
          onRegenerate={onRegenerate}
        />
      ))}
    </div>
  );
}

function GenerationItem({
  gen,
  defaultOpen,
  busy,
  onRegenerate,
}: {
  gen: ChatGeneration;
  defaultOpen: boolean;
  busy: boolean;
  onRegenerate: (override: Partial<ExtractedSituation>) => void;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const tier = gen.payload.computed_tier as Tier;

  return (
    <div className="rounded-2xl border border-line bg-paper-lift/40">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
      >
        <div className="flex min-w-0 flex-wrap items-center gap-2.5">
          <span className="postmark text-ink-muted">
            {relativeTime(gen.created_at)}
          </span>
          <span className={cn("postmark font-semibold", `tier-${tier}`)}>
            TIER {tier} — {TIER_LABELS[tier]}
          </span>
          <span className="truncate text-[12.5px] italic text-ink-muted">
            — {gen.payload.recommended.subject}
          </span>
        </div>
        <ChevronDown
          className={cn(
            "size-4 shrink-0 text-ink-muted transition-transform",
            open && "rotate-180",
          )}
        />
      </button>

      {open && (
        <div className="border-t border-line px-4 py-4">
          <DraftResult
            result={gen.payload}
            onRegenerate={onRegenerate}
            busy={busy}
          />
        </div>
      )}
    </div>
  );
}

function relativeTime(iso: string): string {
  const then = new Date(iso).getTime();
  const now = Date.now();
  const diffSec = Math.max(1, Math.round((now - then) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.round(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffH = Math.round(diffMin / 60);
  if (diffH < 24) return `${diffH}h ago`;
  const diffD = Math.round(diffH / 24);
  if (diffD < 30) return `${diffD}d ago`;
  return new Date(iso).toLocaleDateString();
}
