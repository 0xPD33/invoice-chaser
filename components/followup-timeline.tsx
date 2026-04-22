"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { ChatBubble } from "@/components/chat-bubble";
import { TIER_LABELS, type Tier } from "@/lib/escalation";
import type { z } from "zod";
import type { FollowupZ } from "@/lib/schema";

type Followup = z.infer<typeof FollowupZ>;

export function FollowupTimeline({ items }: { items: Followup[] }) {
  return (
    <div className="flex flex-col gap-4">
      {items.map((f, i) => (
        <FollowupItem key={i} item={f} />
      ))}
    </div>
  );
}

function FollowupItem({ item }: { item: Followup }) {
  const [open, setOpen] = useState(false);
  const tier = item.tier as Tier;

  return (
    <div
      className={cn(
        "bubble-scheduled overflow-hidden transition-[padding,background-color,border-color,color] duration-300 ease-out",
        open ? "px-5 py-4" : "px-4 py-3",
      )}
      data-open={open}
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="btn-press flex w-full items-center justify-between gap-3 text-left"
      >
        <div className="flex flex-wrap items-center gap-2.5 min-w-0">
          <span className="postmark font-semibold">
            DAY +{item.send_after_days}
          </span>
          <span className="h-1 w-1 rounded-full bg-current opacity-30" />
          <span className={cn("postmark font-semibold", `tier-${tier}`)}>
            TIER {tier}
          </span>
          <span className="text-[11px] italic opacity-70 truncate">
            — {item.purpose}
          </span>
        </div>
        <ChevronDown
          className={cn(
            "size-4 shrink-0 transition-transform duration-300",
            open && "rotate-180",
          )}
        />
      </button>

      <div
        className="collapse-grid"
        data-open={open ? "true" : "false"}
        aria-hidden={!open}
      >
        <div className="collapse-inner">
          <div className="mt-3 pt-3 border-t border-current/15">
            <div className="mb-2.5 flex items-center gap-2">
              <span className="postmark opacity-60">scheduled draft</span>
              <span className="postmark opacity-60">
                · tier {tier} {TIER_LABELS[tier]}
              </span>
            </div>
            <ChatBubble
              variant="outgoing"
              subject={item.subject}
              body={item.body}
              compact
            />
          </div>
        </div>
      </div>
    </div>
  );
}
