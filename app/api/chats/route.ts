import { NextResponse } from "next/server";
import { createChat, listChats, requireUser } from "@/lib/chats";
import { CreateChatRequestZ } from "@/lib/schema";

export const runtime = "nodejs";

export async function GET() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const items = await listChats();
  return NextResponse.json({ chats: items });
}

export async function POST(req: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: unknown = {};
  try {
    body = await req.json();
  } catch {
    body = {};
  }
  const parsed = CreateChatRequestZ.safeParse(body ?? {});
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const chat = await createChat(parsed.data.title);
  if (!chat) {
    return NextResponse.json({ error: "Failed to create chat" }, { status: 500 });
  }
  return NextResponse.json({ chat });
}
