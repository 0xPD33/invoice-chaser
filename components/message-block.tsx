"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Check, Copy } from "lucide-react";

interface Props {
  subject: string;
  body: string;
  size?: "default" | "compact";
}

export function MessageBlock({ subject, body, size = "default" }: Props) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    const text = `Subject: ${subject}\n\n${body}`;
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <div className="space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            Subject
          </p>
          <p
            className={`mt-1 break-words font-medium text-foreground ${
              size === "default" ? "text-base" : "text-sm"
            }`}
          >
            {subject}
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={copy}
          className="shrink-0"
        >
          {copied ? (
            <>
              <Check className="mr-1.5" />
              Copied
            </>
          ) : (
            <>
              <Copy className="mr-1.5" />
              Copy
            </>
          )}
        </Button>
      </div>
      <div>
        <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
          Body
        </p>
        <pre
          className={`mt-1 whitespace-pre-wrap break-words rounded-md border border-border bg-card p-4 font-sans leading-relaxed text-foreground/90 ${
            size === "default" ? "text-sm" : "text-[13px]"
          }`}
        >
          {body}
        </pre>
      </div>
    </div>
  );
}
