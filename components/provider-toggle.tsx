"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import type { LlmProvider } from "@/lib/schema";

const STORAGE_KEY = "invoice-chaser:provider";

export function useProvider(): [LlmProvider, (p: LlmProvider) => void] {
  const [provider, setProvider] = useState<LlmProvider>("anthropic");

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored === "anthropic" || stored === "groq") setProvider(stored);
    } catch {
      /* localStorage unavailable — keep default */
    }
  }, []);

  const update = (p: LlmProvider) => {
    setProvider(p);
    try {
      window.localStorage.setItem(STORAGE_KEY, p);
    } catch {
      /* no-op */
    }
  };

  return [provider, update];
}

export function ProviderToggle({
  value,
  onChange,
}: {
  value: LlmProvider;
  onChange: (p: LlmProvider) => void;
}) {
  return (
    <div
      role="radiogroup"
      aria-label="Model provider"
      className="inline-flex items-center gap-0.5 rounded-full border border-line bg-paper-deep p-0.5 text-[11px]"
    >
      <ToggleOption
        label="Claude"
        active={value === "anthropic"}
        onClick={() => onChange("anthropic")}
      />
      <ToggleOption
        label="Groq"
        active={value === "groq"}
        onClick={() => onChange("groq")}
      />
    </div>
  );
}

function ToggleOption({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      onClick={onClick}
      className={cn(
        "rounded-full px-2.5 py-1 transition-colors",
        active ? "bg-ink text-paper" : "text-ink-muted hover:text-ink",
      )}
    >
      {label}
    </button>
  );
}
