"use client";

import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { Loader2, FileText, Paperclip, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ExtractionApiResponse } from "@/lib/extraction-schema";
import type { LlmProvider } from "@/lib/schema";

interface InvoiceDropzoneProps {
  onExtracted: (
    response: ExtractionApiResponse,
    file: { name: string; size: number },
  ) => void;
  compact?: boolean;
  provider?: LlmProvider;
}

export function InvoiceDropzone({ onExtracted, compact, provider }: InvoiceDropzoneProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeFile, setActiveFile] = useState<{
    name: string;
    size: number;
  } | null>(null);

  const handleFile = useCallback(
    async (file: File) => {
      setError(null);
      setBusy(true);
      setActiveFile({ name: file.name, size: file.size });
      try {
        const fd = new FormData();
        fd.append("file", file);
        if (provider) fd.append("provider", provider);
        const res = await fetch("/api/extract", {
          method: "POST",
          body: fd,
        });
        const json = await res.json();
        if (!res.ok) {
          setError(json.error ?? `Request failed (${res.status})`);
          return;
        }
        onExtracted(json as ExtractionApiResponse, {
          name: file.name,
          size: file.size,
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
      } finally {
        setBusy(false);
      }
    },
    [onExtracted, provider],
  );

  const onDrop = useCallback(
    (accepted: File[]) => {
      if (accepted.length === 0) return;
      void handleFile(accepted[0]);
    },
    [handleFile],
  );

  const { getRootProps, getInputProps, isDragActive, isDragReject } =
    useDropzone({
      onDrop,
      accept: { "application/pdf": [".pdf"] },
      maxFiles: 1,
      maxSize: 5 * 1024 * 1024,
      disabled: busy,
    });

  return (
    <div className="space-y-2">
      <div
        {...getRootProps()}
        className={cn(
          "relative flex cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed px-6 text-center transition-all duration-300 ease-out",
          compact ? "min-h-24 py-4" : "min-h-36 py-8",
          isDragActive
            ? "pulse-ring -translate-y-0.5 scale-[1.005] border-terracotta bg-terracotta/5"
            : "border-line hover:-translate-y-px hover:border-ink/40 hover:bg-paper-lift/60 hover:shadow-[0_12px_30px_-16px_rgba(26,23,20,0.3)]",
          isDragReject && "border-crimson bg-crimson/5",
          busy && "cursor-wait opacity-80",
        )}
      >
        <input {...getInputProps()} />
        {busy ? (
          <div className="flex flex-col items-center gap-2 text-[13px] text-ink">
            <Loader2 className="size-5 animate-spin text-terracotta" />
            <span>
              Reading{" "}
              <span className="font-mono">
                {activeFile?.name ?? "your invoice"}
              </span>
              …
            </span>
          </div>
        ) : activeFile && !error ? (
          <div className="flex flex-col items-center gap-1 text-[13px]">
            <FileText className="size-5 text-ink" />
            <span className="font-medium text-ink">{activeFile.name}</span>
            <span className="postmark text-ink-muted">
              {formatSize(activeFile.size)} · drop a different PDF to replace
            </span>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-1.5 text-[13px]">
            <div
              className={cn(
                "flex size-9 items-center justify-center rounded-full transition-all duration-300 ease-out",
                isDragActive
                  ? "scale-110 bg-terracotta text-[#FFF5EC]"
                  : "bg-paper-deep text-ink",
              )}
            >
              <Paperclip
                className={cn(
                  "size-4 transition-transform duration-300",
                  isDragActive && "-rotate-12",
                )}
              />
            </div>
            <span className="font-medium text-ink">
              {isDragActive ? "Drop the PDF here" : "Attach an invoice PDF"}
            </span>
            <span className="postmark text-ink-muted">
              pdf · up to 5 mb · click or drag
            </span>
          </div>
        )}
      </div>
      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-crimson/30 bg-crimson/5 p-2.5 text-[12px] text-crimson">
          <AlertCircle className="mt-0.5 size-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}
