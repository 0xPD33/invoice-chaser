import { NextResponse } from "next/server";
import { clearInvoice, requireUser, setInvoice } from "@/lib/chats";
import { LlmProviderZ } from "@/lib/schema";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_BYTES = 5 * 1024 * 1024;

interface Ctx {
  params: Promise<{ id: string }>;
}

export async function PUT(req: Request, ctx: Ctx) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await ctx.params;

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
    return NextResponse.json({ error: "Missing 'file' field" }, { status: 400 });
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

  const providerField = formData.get("provider");
  const providerParsed =
    typeof providerField === "string"
      ? LlmProviderZ.safeParse(providerField)
      : null;
  const provider = providerParsed?.success ? providerParsed.data : undefined;

  const result = await setInvoice(id, file, provider);
  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json({
    chat: result.chat,
    extracted: result.extracted,
    warnings: result.warnings,
  });
}

export async function DELETE(_req: Request, ctx: Ctx) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await ctx.params;
  const chat = await clearInvoice(id);
  if (!chat) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ chat });
}
