"use client";

import { useEffect, useRef, useState } from "react";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { SendHorizonal, Loader2, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import type { LlmProvider, SampleSituationApiResponse } from "@/lib/schema";

type Tone = "i_hate_confrontation" | "neutral" | "ready_to_escalate";

interface Props {
  situation: string;
  onSituation: (v: string) => void;
  amount: string;
  onAmount: (v: string) => void;
  currency: string;
  onCurrency: (v: string) => void;
  days: string;
  onDays: (v: string) => void;
  tone: Tone;
  onTone: (v: Tone) => void;
  busy: boolean;
  canSubmit: boolean;
  submitLabel: string;
  onSubmit: () => void;
  placeholder: string;
  hint?: string;
  provider?: LlmProvider;
}

export function Composer({
  situation,
  onSituation,
  amount,
  onAmount,
  currency,
  onCurrency,
  days,
  onDays,
  tone,
  onTone,
  busy,
  canSubmit,
  submitLabel,
  onSubmit,
  placeholder,
  hint,
  provider,
}: Props) {
  const [hasFocus, setHasFocus] = useState(false);
  const expanded = hasFocus || situation.trim().length > 0;

  const [magicBusy, setMagicBusy] = useState(false);
  const [magicError, setMagicError] = useState<string | null>(null);
  const errorTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (errorTimer.current) clearTimeout(errorTimer.current);
    };
  }, []);

  function flashError(msg: string) {
    setMagicError(msg);
    if (errorTimer.current) clearTimeout(errorTimer.current);
    errorTimer.current = setTimeout(() => setMagicError(null), 3000);
  }

  async function generateSample() {
    if (magicBusy) return;
    if (
      situation.trim().length > 20 &&
      !window.confirm(
        "Replace your current situation with a generated example?",
      )
    ) {
      return;
    }
    setMagicBusy(true);
    setMagicError(null);
    try {
      const url = provider
        ? `/api/sample-situation?provider=${provider}`
        : "/api/sample-situation";
      const res = await fetch(url, { method: "POST" });
      if (!res.ok) {
        flashError(`Couldn't generate (${res.status})`);
        return;
      }
      const json = (await res.json()) as SampleSituationApiResponse;
      onSituation(json.situation);
      onAmount(String(json.suggested_amount.value));
      onCurrency(json.suggested_amount.currency);
      onDays(String(json.suggested_days_overdue));
    } catch (err) {
      flashError(err instanceof Error ? err.message : "Network error");
    } finally {
      setMagicBusy(false);
    }
  }

  return (
    <div
      className="pointer-events-none sticky bottom-0 z-20 pb-3 pt-4 sm:pb-5"
      style={{ paddingBottom: "max(env(safe-area-inset-bottom), 0.75rem)" }}
    >
      <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-paper via-paper/90 to-transparent -z-10" />
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (canSubmit) onSubmit();
        }}
        onFocus={() => setHasFocus(true)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
            setHasFocus(false);
          }
        }}
        className="pointer-events-auto mx-auto w-full max-w-3xl px-3 sm:px-4"
      >
        <div
          className={cn(
            "rounded-3xl border border-line bg-paper-lift/95 backdrop-blur-sm ring-1 ring-ink/5 overflow-hidden",
            "transition-[box-shadow,border-color] duration-300 ease-out",
            expanded
              ? "shadow-[0_20px_60px_-20px_rgba(26,23,20,0.3)] border-ink/10"
              : "shadow-[0_10px_30px_-15px_rgba(26,23,20,0.18)]",
          )}
        >
          {/* Collapsible header */}
          <div
            className="collapse-grid"
            data-open={expanded ? "true" : "false"}
            aria-hidden={!expanded}
          >
            <div className="collapse-inner">
              <div className="flex items-center gap-2 px-4 pt-3 pb-1">
                <span className="postmark text-ink-muted">The situation</span>
                <span className="h-px flex-1 bg-line" />
                <span className="postmark hidden text-ink-muted sm:inline">
                  {situation.trim().length} chars
                </span>
              </div>
            </div>
          </div>

          {/* Textarea + inline send button when collapsed */}
          <div
            className={cn(
              "relative flex items-end gap-2 transition-[padding] duration-300 ease-out",
              expanded ? "px-0 py-0" : "pl-4 pr-2 py-1.5",
            )}
          >
            <Textarea
              value={situation}
              onChange={(e) => onSituation(e.target.value)}
              placeholder={expanded ? placeholder : "Describe the situation…"}
              onKeyDown={(e) => {
                if (
                  (e.metaKey || e.ctrlKey) &&
                  e.key === "Enter" &&
                  canSubmit
                ) {
                  e.preventDefault();
                  onSubmit();
                }
              }}
              className={cn(
                "resize-none border-0 bg-transparent text-[15px] leading-relaxed shadow-none transition-[min-height,max-height,padding] duration-300 ease-out focus-visible:ring-0",
                expanded
                  ? "min-h-[88px] max-h-[320px] px-4 py-2 pr-12"
                  : "min-h-[40px] max-h-[40px] overflow-hidden whitespace-nowrap px-0 py-2",
              )}
            />
            {expanded && (
              <div className="pointer-events-none absolute right-2 top-1.5 flex items-center gap-2">
                {magicError && (
                  <span className="pointer-events-none text-[11px] italic text-crimson">
                    {magicError}
                  </span>
                )}
                <button
                  type="button"
                  onClick={generateSample}
                  disabled={magicBusy}
                  title="Generate an example scenario"
                  aria-label="Generate an example scenario"
                  className={cn(
                    "btn-press pointer-events-auto flex size-7 items-center justify-center rounded-full",
                    "text-ink-muted transition-colors duration-200 hover:bg-paper-deep hover:text-terracotta",
                    "disabled:cursor-wait disabled:opacity-60",
                  )}
                >
                  {magicBusy ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="size-3.5" />
                  )}
                </button>
              </div>
            )}
            <div
              className={cn(
                "flex items-center transition-all duration-250 ease-out",
                expanded
                  ? "pointer-events-none w-0 scale-50 opacity-0"
                  : "w-9 scale-100 opacity-100",
              )}
              aria-hidden={expanded}
            >
              <button
                type="submit"
                disabled={!canSubmit || expanded}
                tabIndex={expanded ? -1 : 0}
                aria-label={submitLabel}
                className={cn(
                  "btn-press group flex size-9 shrink-0 items-center justify-center rounded-full",
                  "bg-terracotta text-[#FFF5EC] shadow-[0_6px_18px_-8px_var(--terracotta)]",
                  "hover:brightness-110",
                  "disabled:bg-paper-deep disabled:text-ink-muted disabled:shadow-none disabled:cursor-not-allowed",
                )}
              >
                {busy ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <SendHorizonal className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                )}
              </button>
            </div>
          </div>

          {/* Collapsible chip row */}
          <div
            className="collapse-grid"
            data-open={expanded ? "true" : "false"}
            aria-hidden={!expanded}
          >
            <div className="collapse-inner">
              <div className="flex flex-wrap items-center gap-1.5 border-t border-line px-2 py-2.5 sm:gap-2 sm:px-3 sm:py-3">
                <Chip label="Amount">
                  <Input
                    type="number"
                    inputMode="decimal"
                    min={0}
                    step="0.01"
                    value={amount}
                    onChange={(e) => onAmount(e.target.value)}
                    placeholder="4200"
                    tabIndex={expanded ? 0 : -1}
                    className="h-6 w-16 rounded-none border-0 bg-transparent px-0 text-[13px] font-mono shadow-none focus-visible:ring-0 sm:w-20"
                  />
                  <Input
                    aria-label="Currency"
                    value={currency}
                    maxLength={4}
                    onChange={(e) => onCurrency(e.target.value.toUpperCase())}
                    tabIndex={expanded ? 0 : -1}
                    className="h-6 w-10 rounded-none border-0 bg-transparent px-0 text-[13px] font-mono uppercase shadow-none focus-visible:ring-0 sm:w-11"
                  />
                </Chip>

                <Chip label="Overdue">
                  <Input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    value={days}
                    onChange={(e) => onDays(e.target.value)}
                    placeholder="32"
                    tabIndex={expanded ? 0 : -1}
                    className="h-6 w-10 rounded-none border-0 bg-transparent px-0 text-[13px] font-mono shadow-none focus-visible:ring-0 sm:w-12"
                  />
                  <span className="text-[12px] text-ink-muted">d</span>
                </Chip>

                <div className="inline-flex items-center gap-0 rounded-full border border-line bg-paper p-0.5">
                  <ToneOption
                    active={tone === "i_hate_confrontation"}
                    onClick={() => onTone("i_hate_confrontation")}
                    label="Soft"
                    tabbable={expanded}
                  />
                  <ToneOption
                    active={tone === "neutral"}
                    onClick={() => onTone("neutral")}
                    label="Neutral"
                    tabbable={expanded}
                  />
                  <ToneOption
                    active={tone === "ready_to_escalate"}
                    onClick={() => onTone("ready_to_escalate")}
                    label="Firm"
                    tabbable={expanded}
                  />
                </div>

                <div className="ml-auto flex items-center gap-3">
                  {hint && (
                    <span className="hidden text-[12px] italic text-ink-muted sm:inline">
                      {hint}
                    </span>
                  )}
                  <button
                    type="submit"
                    disabled={!canSubmit}
                    tabIndex={expanded ? 0 : -1}
                    aria-label={submitLabel}
                    className={cn(
                      "btn-press group relative flex items-center gap-2 rounded-full px-3 py-2 text-[13px] font-medium sm:px-4",
                      "bg-terracotta text-[#FFF5EC] shadow-[0_6px_18px_-8px_var(--terracotta)]",
                      "transition-[filter,background-color] duration-200 hover:brightness-110",
                      "disabled:bg-paper-deep disabled:text-ink-muted disabled:shadow-none disabled:cursor-not-allowed",
                    )}
                  >
                    {busy ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <SendHorizonal className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                    )}
                    <span className="hidden sm:inline">{submitLabel}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer hint — animated fade/height */}
        <div
          className={cn(
            "overflow-hidden transition-[max-height,opacity,margin] duration-300 ease-out",
            expanded ? "mt-2 max-h-8 opacity-100" : "mt-0 max-h-0 opacity-0",
          )}
          aria-hidden={!expanded}
        >
          <p className="text-center text-[11px] text-ink-muted">
            <span className="font-mono hidden sm:inline">⌘↵</span>
            <span className="hidden sm:inline"> to draft · </span>
            <span>nothing is sent until you copy it</span>
          </p>
        </div>
      </form>
    </div>
  );
}

function Chip({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="inline-flex items-center gap-1.5 rounded-full border border-line bg-paper px-2.5 py-1 transition-colors duration-200 hover:border-ink/30 focus-within:border-ink focus-within:bg-paper-lift sm:gap-2 sm:px-3">
      <span className="postmark text-ink-muted">{label}</span>
      {children}
    </label>
  );
}

function ToneOption({
  active,
  onClick,
  label,
  tabbable = true,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  tabbable?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      tabIndex={tabbable ? 0 : -1}
      className={cn(
        "btn-press rounded-full px-3 py-1 text-[12px] font-medium transition-colors duration-200",
        active ? "bg-ink text-paper" : "text-ink-muted hover:text-ink",
      )}
    >
      {label}
    </button>
  );
}
