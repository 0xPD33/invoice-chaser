"use client";

import { useState } from "react";
import { ChatBubble } from "@/components/chat-bubble";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import type { z } from "zod";
import type { FinalNoticeZ } from "@/lib/schema";

type FinalNotice = z.infer<typeof FinalNoticeZ>;

export function FinalNoticeCard({ notice }: { notice: FinalNotice }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="envelope overflow-hidden transition-shadow duration-300 hover:shadow-[0_18px_48px_-24px_rgba(143,42,31,0.45)]">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="btn-press flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors"
      >
        <div className="flex items-center gap-3">
          <div
            className={cn(
              "flex size-9 shrink-0 items-center justify-center rounded-sm border border-crimson/50 bg-paper transition-transform duration-300",
              open && "rotate-[-4deg]",
            )}
          >
            <span className="postmark text-crimson">T5</span>
          </div>
          <div>
            <p className="font-display text-[16px] font-medium">
              Final notice
            </p>
            <p className="text-[12px] text-ink-muted">
              Held in reserve — check prerequisites before sending.
            </p>
          </div>
        </div>
        <ChevronDown
          className={cn(
            "size-4 shrink-0 text-ink-muted transition-transform duration-300",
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
          <div className="border-t border-line px-5 py-4 space-y-5 bg-paper-lift">
            <div>
              <p className="postmark mb-2.5 text-crimson">
                Before you send — verify
              </p>
              <ul className="space-y-2">
                {notice.prerequisites.map((p, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2.5 text-[13.5px] leading-relaxed text-ink"
                  >
                    <span className="mt-[5px] inline-block size-3 shrink-0 rounded-[2px] border border-crimson/60" />
                    <span>{p}</span>
                  </li>
                ))}
              </ul>
            </div>
            <ChatBubble
              variant="outgoing"
              subject={notice.subject}
              body={notice.body}
              compact
              dayLabel="FINAL · SEND LAST"
              tierNumber={5}
              tierLabel="TIER 5"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
