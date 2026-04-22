"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { Check, Copy } from "lucide-react";

interface ChatBubbleProps {
  subject?: string;
  body: string;
  variant?: "outgoing" | "incoming" | "scheduled";
  dayLabel?: string;
  tierLabel?: string;
  tierNumber?: 1 | 2 | 3 | 4 | 5;
  purpose?: string;
  onToggle?: () => void;
  open?: boolean;
  compact?: boolean;
  meta?: React.ReactNode;
  /** If provided, bubble is collapsible (summary shown when closed). */
  summary?: React.ReactNode;
}

export function ChatBubble({
  subject,
  body,
  variant = "outgoing",
  dayLabel,
  tierLabel,
  tierNumber,
  purpose,
  compact,
  meta,
}: ChatBubbleProps) {
  const [copied, setCopied] = useState(false);
  const align = variant === "outgoing" ? "items-end" : "items-start";

  async function copy() {
    const text = subject ? `Subject: ${subject}\n\n${body}` : body;
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  const tierClass = tierNumber ? `tier-${tierNumber}` : "tier-3";

  return (
    <div className={cn("flex flex-col gap-1.5", align)}>
      {(dayLabel || tierLabel || purpose) && (
        <div
          className={cn(
            "flex flex-wrap items-center gap-2 px-1",
            variant === "outgoing" ? "justify-end" : "justify-start",
          )}
        >
          {dayLabel && (
            <span className="postmark text-ink-muted">{dayLabel}</span>
          )}
          {tierLabel && (
            <span
              className={cn("postmark font-semibold", tierClass)}
              title="Escalation tier"
            >
              {tierLabel}
            </span>
          )}
          {purpose && (
            <span className="text-[11px] italic text-ink-muted">
              — {purpose}
            </span>
          )}
        </div>
      )}

      <div
        className={cn(
          variant === "outgoing" ? "bubble-out" : "bubble-in",
          "max-w-[88%] px-5 py-4",
          compact && "max-w-[92%] px-4 py-3",
        )}
      >
        {subject && (
          <div className="mb-2.5 flex items-start justify-between gap-3 pb-2.5 border-b border-current/15">
            <div className="min-w-0 flex-1">
              <p className="postmark opacity-60 mb-0.5">Subject</p>
              <p
                className={cn(
                  "font-display font-medium leading-snug",
                  compact ? "text-[15px]" : "text-[17px]",
                )}
              >
                {subject}
              </p>
            </div>
            <button
              type="button"
              onClick={copy}
              className={cn(
                "btn-press shrink-0 flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium transition-colors duration-200",
                variant === "outgoing"
                  ? "bg-white/10 hover:bg-white/20 text-current"
                  : "bg-ink/5 hover:bg-ink/10 text-ink",
              )}
              aria-label="Copy message"
            >
              {copied ? (
                <>
                  <Check className="size-3 pop-in" />
                  <span className="fade-swap">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="size-3" />
                  Copy
                </>
              )}
            </button>
          </div>
        )}
        <pre
          className={cn(
            "whitespace-pre-wrap break-words font-sans leading-relaxed",
            compact ? "text-[13.5px]" : "text-[14.5px]",
          )}
        >
          {body}
        </pre>
        {meta && <div className="mt-3 pt-3 border-t border-current/15">{meta}</div>}
      </div>
    </div>
  );
}

export function SystemLine({
  children,
  accent,
}: {
  children: React.ReactNode;
  accent?: boolean;
}) {
  return (
    <div className="flex items-center justify-center px-4">
      <div
        className={cn(
          "max-w-[520px] rounded-full px-4 py-1.5 text-center text-[12px]",
          accent
            ? "bg-terracotta/10 text-terracotta border border-terracotta/20"
            : "bg-paper-deep/60 text-ink-muted",
        )}
      >
        {children}
      </div>
    </div>
  );
}

export function DayDivider({ label }: { label: string }) {
  return (
    <div className="day-divider px-4 py-2">
      <span className="postmark whitespace-nowrap">{label}</span>
    </div>
  );
}
