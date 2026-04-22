"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, Check } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { ExtractedInvoice } from "@/lib/extraction-schema";

interface ExtractedFieldsPreviewProps {
  fields: ExtractedInvoice;
  onConfirm: (fields: ExtractedInvoice) => void;
}

type EditableKey =
  | "vendor_name"
  | "client_name"
  | "invoice_number"
  | "issue_date"
  | "due_date"
  | "currency"
  | "total"
  | "payment_terms";

export function ExtractedFieldsPreview({
  fields,
  onConfirm,
}: ExtractedFieldsPreviewProps) {
  const [edited, setEdited] = useState<ExtractedInvoice>(fields);

  const lowConfidence = edited.extraction_confidence === "low";
  const warnings = edited.extraction_warnings;

  const rows: Array<{
    key: EditableKey;
    label: string;
    value: string;
    flag?: boolean;
  }> = useMemo(
    () => [
      {
        key: "vendor_name",
        label: "Vendor",
        value: edited.vendor.name ?? "",
        flag: !edited.vendor.name,
      },
      {
        key: "client_name",
        label: "Client",
        value: edited.client.name ?? "",
        flag: !edited.client.name,
      },
      {
        key: "invoice_number",
        label: "Invoice #",
        value: edited.invoice_number ?? "",
        flag: !edited.invoice_number,
      },
      {
        key: "issue_date",
        label: "Issued",
        value: edited.issue_date ?? "",
        flag: !edited.issue_date,
      },
      {
        key: "due_date",
        label: "Due",
        value: edited.due_date ?? "",
        flag: !edited.due_date,
      },
      {
        key: "payment_terms",
        label: "Terms",
        value: edited.payment_terms ?? "",
      },
      {
        key: "currency",
        label: "Currency",
        value: edited.currency ?? "",
        flag: !edited.currency,
      },
      {
        key: "total",
        label: "Total",
        value: edited.total != null ? String(edited.total) : "",
        flag: edited.total == null,
      },
    ],
    [edited],
  );

  function update(key: EditableKey, raw: string) {
    setEdited((prev) => {
      const next = { ...prev };
      switch (key) {
        case "vendor_name":
          next.vendor = { ...prev.vendor, name: raw || null };
          break;
        case "client_name":
          next.client = { ...prev.client, name: raw || null };
          break;
        case "invoice_number":
          next.invoice_number = raw || null;
          break;
        case "issue_date":
          next.issue_date = raw || null;
          break;
        case "due_date":
          next.due_date = raw || null;
          break;
        case "payment_terms":
          next.payment_terms = raw || null;
          break;
        case "currency":
          next.currency = raw ? raw.toUpperCase() : null;
          break;
        case "total": {
          const n = Number(raw);
          next.total = raw && Number.isFinite(n) ? n : null;
          break;
        }
      }
      return next;
    });
  }

  return (
    <div className="bubble-in max-w-[92%] space-y-4 px-5 py-4">
      <div className="flex items-start justify-between gap-3 border-b border-line pb-3">
        <div>
          <p className="postmark text-ink-muted">receipt · extracted</p>
          <p className="mt-0.5 font-display text-[16px] font-medium">
            {lowConfidence
              ? "Low confidence — please double-check."
              : "We read your invoice. Confirm or correct."}
          </p>
        </div>
        <ConfidenceBadge level={edited.extraction_confidence} />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {rows.map((row) => (
          <FieldRow
            key={row.key}
            label={row.label}
            value={row.value}
            flag={row.flag ?? false}
            onChange={(v) => update(row.key, v)}
          />
        ))}
      </div>

      {warnings.length > 0 && (
        <div className="rounded-xl border border-amber-ink/30 bg-amber-ink/10 p-3 text-[12px] text-ink">
          <div className="mb-1.5 flex items-center gap-1.5 font-medium text-amber-ink">
            <AlertTriangle className="size-3.5" />
            <span className="postmark">things to check</span>
          </div>
          <ul className="ml-5 list-disc space-y-0.5">
            {warnings.map((w, i) => (
              <li key={i}>{w}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => onConfirm(edited)}
          className="group inline-flex items-center gap-2 rounded-full bg-ink px-4 py-2 text-[12.5px] font-medium text-paper transition-all hover:brightness-125 active:scale-[0.98]"
        >
          <Check className="size-3.5" />
          Use these details
        </button>
      </div>
    </div>
  );
}

function FieldRow({
  label,
  value,
  flag,
  onChange,
}: {
  label: string;
  value: string;
  flag: boolean;
  onChange: (v: string) => void;
}) {
  return (
    <div className="space-y-1">
      <label className="postmark text-ink-muted">{label}</label>
      <Input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        title={
          flag ? "Missing or low confidence — please double-check." : undefined
        }
        className={cn(
          "h-9 bg-paper border-line",
          flag && "border-amber-ink/60 focus-visible:ring-amber-ink/30",
        )}
      />
    </div>
  );
}

function ConfidenceBadge({ level }: { level: "high" | "medium" | "low" }) {
  const styles = {
    high: "border-olive/40 bg-olive/10 text-olive",
    medium: "border-amber-ink/40 bg-amber-ink/10 text-amber-ink",
    low: "border-crimson/40 bg-crimson/10 text-crimson",
  };
  return (
    <span
      className={cn(
        "postmark shrink-0 rounded-full border px-2 py-0.5",
        styles[level],
      )}
    >
      {level} conf
    </span>
  );
}
