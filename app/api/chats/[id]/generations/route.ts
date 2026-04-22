import { NextResponse } from "next/server";
import { addGeneration, requireUser, updateChat, getChat } from "@/lib/chats";
import { runDraftPipeline } from "@/lib/draft-pipeline";
import { GenerateRequestZ } from "@/lib/schema";
import { z } from "zod";

export const runtime = "nodejs";
export const maxDuration = 60;

interface Ctx {
  params: Promise<{ id: string }>;
}

export async function POST(req: Request, ctx: Ctx) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await ctx.params;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = GenerateRequestZ.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid request", issues: z.treeifyError(parsed.error) },
      { status: 400 },
    );
  }

  const existing = await getChat(id);
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const result = await runDraftPipeline(parsed.data);
  if (!result.ok) {
    return NextResponse.json(
      { error: result.error, issues: result.issues },
      { status: result.status },
    );
  }

  const ex = result.data.extracted_situation;
  const chatPatch: Parameters<typeof updateChat>[1] = {
    situation: parsed.data.situation,
    amount_value: ex.amount.value,
    amount_currency: ex.amount.currency,
    days_overdue: ex.days_overdue,
    user_tone_preference: parsed.data.user_tone_preference ?? null,
  };
  if (existing.chat.title === "Untitled chat") {
    const name = ex.client_name?.trim() || "Untitled";
    chatPatch.title = `${name} — ${ex.amount.currency}${ex.amount.value}`;
  }
  await updateChat(id, chatPatch);

  const generation = await addGeneration({
    chatId: id,
    request: parsed.data,
    response: result.data,
  });
  if (!generation) {
    return NextResponse.json(
      { error: "Failed to save generation" },
      { status: 500 },
    );
  }

  return NextResponse.json({ generation });
}
