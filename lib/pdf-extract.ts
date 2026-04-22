import { extractText, getDocumentProxy } from "unpdf";

export interface PdfExtractResult {
  text: string;
  pageCount: number;
}

export async function extractPdfText(buffer: Buffer): Promise<PdfExtractResult> {
  const bytes = new Uint8Array(buffer);
  const pdf = await getDocumentProxy(bytes);
  const { text, totalPages } = await extractText(pdf, { mergePages: true });
  const merged = Array.isArray(text) ? text.join("\n") : text;
  return { text: merged.trim(), pageCount: totalPages };
}
