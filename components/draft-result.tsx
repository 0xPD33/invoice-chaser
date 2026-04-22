"use client";

import { useState } from "react";
import { ChatBubble, DayDivider, SystemLine } from "@/components/chat-bubble";
import { TierExplanation } from "@/components/tier-explanation";
import { VariantTabs } from "@/components/variant-tabs";
import { FollowupTimeline } from "@/components/followup-timeline";
import { FinalNoticeCard } from "@/components/final-notice-card";
import { EditExtracted } from "@/components/edit-extracted";
import { Check, Copy } from "lucide-react";
import {
  TIER_LABELS,
  softerTier as softerTierFn,
  firmerTier as firmerTierFn,
  type Tier,
} from "@/lib/escalation";
import type { DraftResponse, ExtractedSituation } from "@/lib/schema";

interface Props {
  result: DraftResponse;
  onRegenerate: (override: Partial<ExtractedSituation>) => void;
  busy: boolean;
}

export function DraftResult({ result, onRegenerate, busy }: Props) {
  const tier = result.computed_tier as Tier;
  const sTier = softerTierFn(tier);
  const fTier = firmerTierFn(tier);
  const [activeVariant, setActiveVariant] = useState<
    "recommended" | "softer" | "firmer"
  >("recommended");

  const currentVariant =
    activeVariant === "softer" && result.softer
      ? result.softer
      : activeVariant === "firmer" && result.firmer
        ? result.firmer
        : result.recommended;

  const currentTierNumber =
    activeVariant === "softer" && result.softer
      ? (sTier as Tier)
      : activeVariant === "firmer" && result.firmer && fTier
        ? (fTier as Tier)
        : tier;

  return (
    <div className="thread-stagger flex flex-col gap-5">
      <SystemLine accent>
        drafted · tier {currentTierNumber} — {TIER_LABELS[currentTierNumber]}
      </SystemLine>

      <div key={activeVariant} className="fade-swap">
        <ChatBubble
          variant="outgoing"
          subject={currentVariant.subject}
          body={currentVariant.body}
          dayLabel="DAY 0 · SEND NOW"
          tierLabel={`TIER ${currentTierNumber}`}
          tierNumber={currentTierNumber}
        />
      </div>

      <VariantTabs
        active={activeVariant}
        onChange={setActiveVariant}
        hasSofter={!!result.softer}
        hasFirmer={!!result.firmer}
        softerTier={sTier}
        firmerTier={fTier}
        currentTier={tier}
        softerTradeoff={result.softer?.tradeoff}
        firmerTradeoff={result.firmer?.tradeoff}
      />

      <TierExplanation
        tier={tier}
        modifiers={result.tier_modifiers_applied}
        rationale={result.tier_rationale}
      />

      <EditExtracted
        extracted={result.extracted_situation}
        onRegenerate={onRegenerate}
        busy={busy}
      />

      {result.followup_sequence.length > 0 && (
        <>
          <DayDivider label="◦ if they ghost ◦" />
          <FollowupTimeline items={result.followup_sequence} />
        </>
      )}

      <DayDivider label="◦ held in reserve ◦" />
      <FinalNoticeCard notice={result.final_notice} />

      <CopyAllFooter result={result} />
    </div>
  );
}

function CopyAllFooter({ result }: { result: DraftResponse }) {
  const [copied, setCopied] = useState(false);

  async function copyAll() {
    const parts: string[] = [];
    parts.push(`=== Send now (Tier ${result.computed_tier}) ===\n`);
    parts.push(`Subject: ${result.recommended.subject}\n`);
    parts.push(result.recommended.body);
    for (const fu of result.followup_sequence) {
      parts.push(
        `\n\n=== +${fu.send_after_days} days (Tier ${fu.tier}) ===\n`,
      );
      parts.push(`Subject: ${fu.subject}\n`);
      parts.push(fu.body);
    }
    parts.push(`\n\n=== Final notice (Tier 5) ===\n`);
    parts.push(`Subject: ${result.final_notice.subject}\n`);
    parts.push(result.final_notice.body);

    await navigator.clipboard.writeText(parts.join(""));
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className="flex justify-center pt-2 pb-6">
      <button
        type="button"
        onClick={copyAll}
        className="btn-press group inline-flex items-center gap-2 rounded-full border border-line bg-paper-lift px-5 py-2.5 text-[13px] text-ink transition-all duration-200 hover:-translate-y-0.5 hover:border-ink hover:shadow-[0_14px_32px_-16px_rgba(26,23,20,0.55)]"
      >
        {copied ? (
          <>
            <Check className="size-3.5 text-olive pop-in" />
            <span className="fade-swap">Full sequence copied</span>
          </>
        ) : (
          <>
            <Copy className="size-3.5 transition-transform duration-200 group-hover:scale-110" />
            <span>Copy entire sequence as draft</span>
            <span className="postmark text-ink-muted">
              · 1 + {result.followup_sequence.length} + final
            </span>
          </>
        )}
      </button>
    </div>
  );
}
