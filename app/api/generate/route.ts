import { NextResponse } from "next/server";
import { runDraftPipeline } from "@/lib/draft-pipeline";
import { GenerateRequestZ } from "@/lib/schema";
import { z } from "zod";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: Request) {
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
  const result = await runDraftPipeline(parsed.data);
  if (!result.ok) {
    return NextResponse.json(
      { error: result.error, issues: result.issues },
      { status: result.status },
    );
  }
  return NextResponse.json(result.data);
}
