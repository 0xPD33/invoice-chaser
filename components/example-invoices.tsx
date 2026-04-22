"use client";

import { useEffect, useState } from "react";
import { FileText, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface Manifest {
  filename: string;
  label: string;
  badge?: string;
}

interface ExampleInvoicesProps {
  onPick: (file: File) => void;
  disabled?: boolean;
}

export function ExampleInvoices({ onPick, disabled }: ExampleInvoicesProps) {
  const [examples, setExamples] = useState<Manifest[]>([]);
  const [loadingId, setLoadingId] = useState<string | null>(null);

  useEffect(() => {
    fetch("/examples/manifest.json")
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => Array.isArray(data) && setExamples(data))
      .catch(() => setExamples([]));
  }, []);

  if (examples.length === 0) return null;

  async function pick(m: Manifest) {
    if (disabled) return;
    setLoadingId(m.filename);
    try {
      const res = await fetch(`/examples/${m.filename}`);
      const blob = await res.blob();
      const file = new File([blob], m.filename, { type: "application/pdf" });
      onPick(file);
    } finally {
      setLoadingId(null);
    }
  }

  return (
    <div>
      <div className="mb-3 flex items-center gap-2">
        <span className="postmark text-ink-muted">or try a sample</span>
        <span className="h-px flex-1 bg-line" />
      </div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {examples.map((m) => (
          <button
            key={m.filename}
            type="button"
            onClick={() => pick(m)}
            disabled={disabled || loadingId === m.filename}
            className={cn(
              "group flex h-full flex-col gap-2 rounded-2xl border border-line bg-paper-lift p-3 text-left transition-all",
              "hover:border-ink hover:shadow-[0_12px_24px_-16px_rgba(26,23,20,0.4)]",
              "disabled:cursor-not-allowed disabled:opacity-60",
            )}
          >
            <div className="flex items-center justify-between">
              <div className="flex size-7 items-center justify-center rounded-md bg-paper-deep">
                <FileText className="size-3.5 text-ink" />
              </div>
              {m.badge && (
                <span className="postmark rounded-full border border-line bg-paper px-2 py-0.5 text-terracotta">
                  {m.badge}
                </span>
              )}
            </div>
            <span className="text-[12.5px] font-medium leading-snug text-ink">
              {m.label}
            </span>
            {loadingId === m.filename && (
              <span className="flex items-center gap-1 text-[11px] text-ink-muted">
                <Loader2 className="size-3 animate-spin" />
                loading…
              </span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
