import { createClient } from "@/lib/supabase/server";
import { extractPdfText } from "@/lib/pdf-extract";
import {
  INVOICE_EXTRACTION_SYSTEM_PROMPT,
  buildInvoiceExtractionUserPrompt,
} from "@/lib/extraction-prompt";
import { jsonChat } from "@/lib/llm";
import { ExtractedInvoiceZ, type ExtractedInvoice } from "@/lib/extraction-schema";
import type {
  Chat,
  ChatGeneration,
  ChatSummary,
  DraftRequest,
  DraftResponse,
} from "@/lib/schema";

const BUCKET = "invoices";
const MIN_TEXT_CHARS = 50;

export interface AuthedUser {
  id: string;
}

export async function requireUser(): Promise<AuthedUser | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  return { id: user.id };
}

export async function listChats(): Promise<ChatSummary[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("chats")
    .select("id, title, invoice_storage_path, created_at, updated_at")
    .order("updated_at", { ascending: false });
  if (error || !data) return [];
  return data.map((row) => ({
    id: row.id as string,
    title: row.title as string,
    has_invoice: !!row.invoice_storage_path,
    created_at: row.created_at as string,
    updated_at: row.updated_at as string,
  }));
}

export async function createChat(title?: string): Promise<Chat | null> {
  const supabase = await createClient();
  const user = await requireUser();
  if (!user) return null;

  const { data, error } = await supabase
    .from("chats")
    .insert({ user_id: user.id, title: title?.trim() || "Untitled chat" })
    .select("*")
    .single();
  if (error || !data) return null;
  return data as Chat;
}

export async function getChat(
  id: string,
): Promise<{ chat: Chat; generations: ChatGeneration[]; invoice_signed_url: string | null } | null> {
  const supabase = await createClient();
  const { data: chat, error } = await supabase
    .from("chats")
    .select("*")
    .eq("id", id)
    .single();
  if (error || !chat) return null;

  const { data: gens } = await supabase
    .from("chat_generations")
    .select("*")
    .eq("chat_id", id)
    .order("created_at", { ascending: false });

  let signedUrl: string | null = null;
  const path = (chat as Chat).invoice_storage_path;
  if (path) {
    const { data: signed } = await supabase.storage
      .from(BUCKET)
      .createSignedUrl(path, 3600);
    signedUrl = signed?.signedUrl ?? null;
  }

  return {
    chat: chat as Chat,
    generations: (gens ?? []) as ChatGeneration[],
    invoice_signed_url: signedUrl,
  };
}

export async function updateChat(
  id: string,
  patch: Partial<{
    title: string;
    situation: string;
    amount_value: number | null;
    amount_currency: string | null;
    days_overdue: number | null;
    user_tone_preference: string | null;
  }>,
): Promise<Chat | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("chats")
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select("*")
    .single();
  if (error || !data) return null;
  return data as Chat;
}

export async function deleteChat(id: string): Promise<boolean> {
  const supabase = await createClient();
  const { data: chat } = await supabase
    .from("chats")
    .select("invoice_storage_path")
    .eq("id", id)
    .single();
  const path = (chat as { invoice_storage_path: string | null } | null)
    ?.invoice_storage_path;
  if (path) {
    await supabase.storage.from(BUCKET).remove([path]);
  }
  const { error } = await supabase.from("chats").delete().eq("id", id);
  return !error;
}

interface AddGenerationInput {
  chatId: string;
  request: DraftRequest;
  response: DraftResponse;
}

export async function addGeneration({
  chatId,
  request,
  response,
}: AddGenerationInput): Promise<ChatGeneration | null> {
  const supabase = await createClient();
  const user = await requireUser();
  if (!user) return null;

  const { data, error } = await supabase
    .from("chat_generations")
    .insert({
      chat_id: chatId,
      user_id: user.id,
      situation_snapshot: request.situation,
      amount_snapshot: request.amount ?? null,
      days_overdue_snapshot: request.days_overdue ?? null,
      tone_preference_snapshot: request.user_tone_preference ?? null,
      payload: response,
    })
    .select("*")
    .single();
  if (error || !data) return null;

  await supabase
    .from("chats")
    .update({ updated_at: new Date().toISOString() })
    .eq("id", chatId);

  return data as ChatGeneration;
}

export interface SetInvoiceResult {
  chat: Chat;
  extracted: ExtractedInvoice | null;
  warnings: string[];
}

export async function setInvoice(
  chatId: string,
  file: File,
  provider?: import("@/lib/schema").LlmProvider,
): Promise<SetInvoiceResult | { error: string; status: number }> {
  const supabase = await createClient();
  const user = await requireUser();
  if (!user) return { error: "Unauthorized", status: 401 };

  const { data: existing } = await supabase
    .from("chats")
    .select("*")
    .eq("id", chatId)
    .single();
  if (!existing) return { error: "Chat not found", status: 404 };
  const current = existing as Chat;

  if (current.invoice_storage_path) {
    await supabase.storage
      .from(BUCKET)
      .remove([current.invoice_storage_path]);
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const path = `${user.id}/${chatId}/${crypto.randomUUID()}-${safeName}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  const { error: upErr } = await supabase.storage
    .from(BUCKET)
    .upload(path, buffer, {
      contentType: file.type || "application/pdf",
      upsert: false,
    });
  if (upErr) return { error: `Upload failed: ${upErr.message}`, status: 500 };

  let extracted: ExtractedInvoice | null = null;
  let warnings: string[] = [];
  try {
    const { text } = await extractPdfText(buffer);
    if (text.length >= MIN_TEXT_CHARS) {
      const raw = await jsonChat<unknown>({
        system: INVOICE_EXTRACTION_SYSTEM_PROMPT,
        user: buildInvoiceExtractionUserPrompt(text),
        temperature: 0.1,
        provider,
      });
      const parsed = ExtractedInvoiceZ.safeParse(raw);
      if (parsed.success) {
        extracted = parsed.data;
        warnings = parsed.data.extraction_warnings;
      } else {
        warnings = ["Extraction returned malformed JSON; manual entry recommended."];
      }
    } else {
      warnings = [
        "PDF appears to be scanned or image-based; manual entry recommended.",
      ];
    }
  } catch (err) {
    warnings = [
      `Could not extract text: ${err instanceof Error ? err.message : String(err)}`,
    ];
  }

  const patch: Record<string, unknown> = {
    invoice_storage_path: path,
    invoice_filename: file.name,
    invoice_size_bytes: file.size,
    invoice_extracted_fields: extracted,
    invoice_extraction_warnings: warnings,
    invoice_uploaded_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  if (extracted) {
    if (current.amount_value == null && extracted.total != null) {
      patch.amount_value = extracted.total;
    }
    if (!current.amount_currency && extracted.currency) {
      patch.amount_currency = extracted.currency;
    }
    if (current.days_overdue == null && extracted.due_date) {
      const ms = Date.parse(extracted.due_date);
      if (!Number.isNaN(ms)) {
        patch.days_overdue = Math.max(
          0,
          Math.floor((Date.now() - ms) / (1000 * 60 * 60 * 24)),
        );
      }
    }
    if (current.title === "Untitled chat") {
      const name =
        extracted.vendor.name?.trim() ||
        extracted.client.name?.trim() ||
        "Untitled";
      const cur = extracted.currency ?? current.amount_currency ?? "";
      const total =
        extracted.total != null ? extracted.total.toLocaleString() : "";
      const right = cur || total ? ` — ${cur}${cur && total ? " " : ""}${total}` : "";
      patch.title = `${name}${right}`.trim();
    }
  }

  const { data: updated, error: updErr } = await supabase
    .from("chats")
    .update(patch)
    .eq("id", chatId)
    .select("*")
    .single();
  if (updErr || !updated) {
    return { error: `Failed to update chat: ${updErr?.message ?? "unknown"}`, status: 500 };
  }

  return { chat: updated as Chat, extracted, warnings };
}

export async function clearInvoice(chatId: string): Promise<Chat | null> {
  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("chats")
    .select("invoice_storage_path")
    .eq("id", chatId)
    .single();
  const path = (existing as { invoice_storage_path: string | null } | null)
    ?.invoice_storage_path;
  if (path) {
    await supabase.storage.from(BUCKET).remove([path]);
  }
  const { data, error } = await supabase
    .from("chats")
    .update({
      invoice_storage_path: null,
      invoice_filename: null,
      invoice_size_bytes: null,
      invoice_extracted_fields: null,
      invoice_extraction_warnings: null,
      invoice_uploaded_at: null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", chatId)
    .select("*")
    .single();
  if (error || !data) return null;
  return data as Chat;
}

export async function signedInvoiceUrl(chatId: string): Promise<string | null> {
  const supabase = await createClient();
  const { data: chat } = await supabase
    .from("chats")
    .select("invoice_storage_path")
    .eq("id", chatId)
    .single();
  const path = (chat as { invoice_storage_path: string | null } | null)
    ?.invoice_storage_path;
  if (!path) return null;
  const { data } = await supabase.storage.from(BUCKET).createSignedUrl(path, 3600);
  return data?.signedUrl ?? null;
}
