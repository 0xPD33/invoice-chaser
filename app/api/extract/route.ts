import { NextResponse } from "next/server";
import { extractPdfText } from "@/lib/pdf-extract";
import {
  INVOICE_EXTRACTION_SYSTEM_PROMPT,
  buildInvoiceExtractionUserPrompt,
} from "@/lib/extraction-prompt";
import { jsonChat } from "@/lib/llm";
import {
  ExtractedInvoiceZ,
  type ExtractionApiResponse,
} from "@/lib/extraction-schema";
import { LlmProviderZ } from "@/lib/schema";
import { z } from "zod";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_BYTES = 5 * 1024 * 1024;
const MIN_TEXT_CHARS = 50;

export async function POST(req: Request) {
  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json(
      { error: "Expected multipart/form-data" },
      { status: 400 },
    );
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: "Missing 'file' field" },
      { status: 400 },
    );
  }

  if (file.size === 0) {
    return NextResponse.json({ error: "Empty file" }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json(
      { error: `File exceeds ${MAX_BYTES / 1024 / 1024}MB limit` },
      { status: 400 },
    );
  }

  const filename = file.name?.toLowerCase() ?? "";
  const looksLikePdf =
    file.type === "application/pdf" || filename.endsWith(".pdf");
  if (!looksLikePdf) {
    return NextResponse.json(
      { error: "Only PDF uploads are supported" },
      { status: 400 },
    );
  }

  let text: string;
  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const extracted = await extractPdfText(buffer);
    text = extracted.text;
  } catch (err) {
    return NextResponse.json(
      {
        error: `Failed to read PDF: ${
          err instanceof Error ? err.message : String(err)
        }`,
      },
      { status: 400 },
    );
  }

  if (text.length < MIN_TEXT_CHARS) {
    const body: ExtractionApiResponse = {
      fields: null,
      extraction_warnings: [
        "PDF appears to be scanned or image-based; manual entry recommended.",
      ],
    };
    return NextResponse.json(body);
  }

  const providerField = formData.get("provider");
  const providerParsed =
    typeof providerField === "string"
      ? LlmProviderZ.safeParse(providerField)
      : null;
  const provider = providerParsed?.success ? providerParsed.data : undefined;

  let raw: unknown;
  try {
    raw = await jsonChat<unknown>({
      system: INVOICE_EXTRACTION_SYSTEM_PROMPT,
      user: buildInvoiceExtractionUserPrompt(text),
      temperature: 0.1,
      provider,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : String(err) },
      { status: 502 },
    );
  }

  const parsed = ExtractedInvoiceZ.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Extraction returned malformed JSON",
        issues: z.treeifyError(parsed.error),
      },
      { status: 502 },
    );
  }

  const body: ExtractionApiResponse = {
    fields: parsed.data,
    extraction_warnings: parsed.data.extraction_warnings,
  };
  return NextResponse.json(body);
}
