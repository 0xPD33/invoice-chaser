"use client";

import { useState } from "react";
import { Download, FileText, RefreshCw, Trash2 } from "lucide-react";
import { ExtractedInvoiceZ, type ExtractedInvoice } from "@/lib/extraction-schema";
import type { Chat } from "@/lib/schema";

interface Props {
  chat: Chat;
  signedUrl: string | null;
  busy: boolean;
  onReplace: (file: File) => void;
  onRemove: () => void;
}

export function ChatInvoiceCard({ chat, signedUrl, busy, onReplace, onRemove }: Props) {
  const [downloading, setDownloading] = useState(false);
  const extracted = parseExtracted(chat.invoice_extracted_fields);
  const warnings = parseWarnings(chat.invoice_extraction_warnings);

  function pickReplacement() {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "application/pdf";
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) return;
      if (!window.confirm("Replace the attached invoice?")) return;
      onReplace(file);
    };
    input.click();
  }

  async function downloadPdf() {
    if (!signedUrl) return;
    setDownloading(true);
    try {
      const a = document.createElement("a");
      a.href = signedUrl;
      a.download = chat.invoice_filename ?? "invoice.pdf";
      a.target = "_blank";
      a.rel = "noopener";
      document.body.appendChild(a);
      a.click();
      a.remove();
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="rounded-2xl border border-line bg-paper-lift/60 px-4 py-4">
      <div className="flex items-start gap-3">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-md border border-line bg-paper">
          <FileText className="size-5 text-ink" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium text-ink">
            {chat.invoice_filename ?? "invoice.pdf"}
          </p>
          <p className="postmark text-ink-muted">
            {formatSize(chat.invoice_size_bytes)} ·{" "}
            {chat.invoice_uploaded_at ? relativeTime(chat.invoice_uploaded_at) : "just now"}
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <IconAction
            label="Download"
            onClick={downloadPdf}
            disabled={!signedUrl || downloading}
            icon={<Download className="size-3.5" />}
          />
          <IconAction
            label="Replace"
            onClick={pickReplacement}
            disabled={busy}
            icon={<RefreshCw className="size-3.5" />}
          />
          <IconAction
            label="Remove"
            onClick={() => {
              if (window.confirm("Remove this invoice from the chat?")) onRemove();
            }}
            disabled={busy}
            icon={<Trash2 className="size-3.5" />}
            danger
          />
        </div>
      </div>

      {extracted && (
        <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 border-t border-line pt-3 text-[12.5px] sm:grid-cols-4">
          <Field label="Vendor" value={extracted.vendor.name} />
          <Field label="Client" value={extracted.client.name} />
          <Field
            label="Total"
            value={
              extracted.total != null
                ? `${extracted.currency ?? ""} ${extracted.total.toLocaleString()}`.trim()
                : null
            }
          />
          <Field label="Due" value={extracted.due_date} />
        </dl>
      )}

      {warnings.length > 0 && (
        <div className="mt-3 rounded-xl border border-amber-ink/30 bg-amber-ink/10 p-2.5 text-[12px] text-ink">
          <p className="postmark mb-1 text-amber-ink">heads up</p>
          <ul className="ml-5 list-disc space-y-0.5">
            {warnings.map((w, i) => (
              <li key={i}>{w}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function Field({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <div className="min-w-0">
      <dt className="postmark text-ink-muted">{label}</dt>
      <dd className="truncate text-ink">{value || "—"}</dd>
    </div>
  );
}

function IconAction({
  label,
  onClick,
  disabled,
  icon,
  danger,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  icon: React.ReactNode;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={label}
      aria-label={label}
      className={
        "rounded-md border border-line bg-paper p-1.5 text-ink-muted transition-colors hover:border-ink hover:text-ink disabled:cursor-not-allowed disabled:opacity-50 " +
        (danger ? "hover:!text-crimson hover:!border-crimson/40" : "")
      }
    >
      {icon}
    </button>
  );
}

function formatSize(bytes: number | null): string {
  if (!bytes) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

function parseExtracted(value: unknown): ExtractedInvoice | null {
  if (!value) return null;
  const parsed = ExtractedInvoiceZ.safeParse(value);
  return parsed.success ? parsed.data : null;
}

function parseWarnings(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((x): x is string => typeof x === "string");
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
