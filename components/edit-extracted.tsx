"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { ChevronDown, Pencil } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ExtractedSituation } from "@/lib/schema";

interface Props {
  extracted: ExtractedSituation;
  onRegenerate: (override: Partial<ExtractedSituation>) => void;
  busy: boolean;
}

export function EditExtracted({ extracted, onRegenerate, busy }: Props) {
  const [open, setOpen] = useState(false);
  const [clientName, setClientName] = useState(extracted.client_name);
  const [amountValue, setAmountValue] = useState(String(extracted.amount.value));
  const [currency, setCurrency] = useState(extracted.amount.currency);
  const [days, setDays] = useState(String(extracted.days_overdue));
  const [pattern, setPattern] = useState(extracted.client_response_pattern);
  const [relationship, setRelationship] = useState(extracted.relationship_value);

  function submit() {
    const valueNum = Number(amountValue);
    const daysNum = Number(days);
    const override: Partial<ExtractedSituation> = {
      client_name: clientName,
      amount: {
        value: Number.isFinite(valueNum) ? valueNum : extracted.amount.value,
        currency: currency || extracted.amount.currency,
      },
      days_overdue: Number.isFinite(daysNum)
        ? Math.max(0, Math.trunc(daysNum))
        : extracted.days_overdue,
      client_response_pattern: pattern,
      relationship_value: relationship,
    };
    onRegenerate(override);
  }

  return (
    <div className="flex justify-center">
      <div className="w-full max-w-[640px]">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className="btn-press group flex w-full items-center justify-between gap-3 rounded-full border border-line bg-paper-lift/60 px-4 py-2 text-left transition-colors duration-200 hover:bg-paper-lift"
        >
          <div className="flex items-center gap-2.5">
            <Pencil className="size-3.5 text-ink-muted transition-colors group-hover:text-ink" />
            <span className="text-[12.5px] text-ink">
              Correct the extracted details
            </span>
          </div>
          <ChevronDown
            className={cn(
              "size-3.5 text-ink-muted transition-transform duration-300",
              open && "rotate-180",
            )}
          />
        </button>

        <div
          className={cn("collapse-grid", open && "mt-2")}
          data-open={open ? "true" : "false"}
          aria-hidden={!open}
        >
          <div className="collapse-inner">
            <div className="space-y-4 rounded-2xl border border-line bg-paper-lift px-5 py-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Client">
                <Input
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                />
              </Field>
              <Field label="Days overdue">
                <Input
                  type="number"
                  min={0}
                  value={days}
                  onChange={(e) => setDays(e.target.value)}
                />
              </Field>
              <Field label="Amount">
                <Input
                  type="number"
                  min={0}
                  step="0.01"
                  value={amountValue}
                  onChange={(e) => setAmountValue(e.target.value)}
                />
              </Field>
              <Field label="Currency">
                <Input
                  value={currency}
                  maxLength={8}
                  onChange={(e) => setCurrency(e.target.value.toUpperCase())}
                />
              </Field>
              <Field label="Client response pattern">
                <select
                  value={pattern}
                  onChange={(e) =>
                    setPattern(
                      e.target.value as ExtractedSituation["client_response_pattern"],
                    )
                  }
                  className="h-9 w-full rounded-md border border-line bg-paper px-3 text-sm"
                >
                  <option value="unknown">unknown</option>
                  <option value="no_response">no_response</option>
                  <option value="excuses">excuses</option>
                  <option value="partial_payment">partial_payment</option>
                  <option value="dispute">dispute</option>
                  <option value="silent_after_promise">silent_after_promise</option>
                </select>
              </Field>
              <Field label="Relationship">
                <select
                  value={relationship}
                  onChange={(e) =>
                    setRelationship(
                      e.target.value as ExtractedSituation["relationship_value"],
                    )
                  }
                  className="h-9 w-full rounded-md border border-line bg-paper px-3 text-sm"
                >
                  <option value="one_off">one_off</option>
                  <option value="ongoing">ongoing</option>
                  <option value="high_value_ongoing">high_value_ongoing</option>
                </select>
              </Field>
            </div>
            <div className="flex justify-end">
              <Button onClick={submit} disabled={busy}>
                {busy ? "Regenerating…" : "Regenerate with edits"}
              </Button>
            </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label className="postmark text-ink-muted">{label}</Label>
      {children}
    </div>
  );
}
