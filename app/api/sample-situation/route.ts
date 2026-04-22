import { NextResponse } from "next/server";
import { z } from "zod";
import { jsonChat } from "@/lib/llm";
import {
  LlmProviderZ,
  SampleSituationApiResponseZ,
  SampleSituationLLMResponseZ,
  type SampleSituationApiResponse,
} from "@/lib/schema";

export const runtime = "nodejs";
export const maxDuration = 60;

type TierTarget = 1 | 2 | 3 | 4 | 5;
type ResponsePattern =
  | "no_response"
  | "excuses"
  | "partial_payment"
  | "dispute"
  | "silent_after_promise";
type RelationshipValue = "one_off" | "ongoing" | "high_value_ongoing";
type AmountBucket = "small" | "mid" | "large";
type Industry =
  | "freelance_design"
  | "dev_agency"
  | "consulting"
  | "trades"
  | "accounting"
  | "marketing"
  | "photography"
  | "legal"
  | "coaching"
  | "manufacturing_supplier";
type WritingStyle =
  | "terse_bullets"
  | "rambling_vent"
  | "professional_neutral"
  | "emotional_frustrated"
  | "first_time_unsure";

interface AxisChoices {
  tier_target: TierTarget;
  response_pattern: ResponsePattern;
  relationship_value: RelationshipValue;
  amount_bucket: AmountBucket;
  industry: Industry;
  writing_style: WritingStyle;
}

const TIER_DAYS_RANGE: Record<TierTarget, [number, number]> = {
  1: [0, 14],
  2: [15, 30],
  3: [31, 60],
  4: [61, 90],
  5: [91, 180],
};

const AMOUNT_BUCKET_RANGE: Record<AmountBucket, [number, number]> = {
  small: [50, 500],
  mid: [500, 5000],
  large: [5000, 50000],
};

const TIER_TARGETS: TierTarget[] = [1, 2, 3, 4, 5];
const RESPONSE_PATTERNS: ResponsePattern[] = [
  "no_response",
  "excuses",
  "partial_payment",
  "dispute",
  "silent_after_promise",
];
const RELATIONSHIP_VALUES: RelationshipValue[] = [
  "one_off",
  "ongoing",
  "high_value_ongoing",
];
const AMOUNT_BUCKETS: AmountBucket[] = ["small", "mid", "large"];
const INDUSTRIES: Industry[] = [
  "freelance_design",
  "dev_agency",
  "consulting",
  "trades",
  "accounting",
  "marketing",
  "photography",
  "legal",
  "coaching",
  "manufacturing_supplier",
];
const WRITING_STYLES: WritingStyle[] = [
  "terse_bullets",
  "rambling_vent",
  "professional_neutral",
  "emotional_frustrated",
  "first_time_unsure",
];

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]!;
}

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pickAxes(): AxisChoices {
  return {
    tier_target: pick(TIER_TARGETS),
    response_pattern: pick(RESPONSE_PATTERNS),
    relationship_value: pick(RELATIONSHIP_VALUES),
    amount_bucket: pick(AMOUNT_BUCKETS),
    industry: pick(INDUSTRIES),
    writing_style: pick(WRITING_STYLES),
  };
}

function pickAmountInBucket(bucket: AmountBucket): number {
  const [min, max] = AMOUNT_BUCKET_RANGE[bucket];
  const raw = Math.random() * (max - min) + min;
  return Math.round(raw * 100) / 100;
}

function pickDaysForTier(tier: TierTarget): number {
  const [min, max] = TIER_DAYS_RANGE[tier];
  return randInt(min, max);
}

function amountInBucket(value: number, bucket: AmountBucket): boolean {
  const [min, max] = AMOUNT_BUCKET_RANGE[bucket];
  return value >= min && value <= max;
}

const SYSTEM_PROMPT = `You generate ONE realistic, freshly-invented invoice-chase situation as if a freelancer or small business owner were pasting it into a "draft my chase email" app for the first time.

VOICE & FORMAT:
- First person, present-tense, written by the freelancer themselves.
- 1 to 3 short paragraphs (or terse bullets, depending on the requested writing_style).
- Messy, human, slightly disorganized — small contradictions in dates are okay ("they said they'd pay last week, no wait, two weeks ago").
- Idiomatic amounts the way a person would type them: "$2,340.50", "AUD 1,800", "about 4k", "around \\u00a3950". Currency may be missing or vague.
- Reference the client by a plausible name or company (invent one). Mention invoice/job context concretely (a project name, line items, hours).
- Vague timelines are okay ("a few weeks back", "Tuesday before last").
- Match the requested writing_style:
  - terse_bullets: short dashed bullets, fragments
  - rambling_vent: longer, runs on, parenthetical asides
  - professional_neutral: calm, clean prose
  - emotional_frustrated: visible frustration, but no slurs / profanity
  - first_time_unsure: hedging, second-guessing, asking for help
- The days_overdue and approximate amount we give you must be reflected in what the freelancer says (you can phrase loosely — "almost a month overdue", "about $3k").

ANTI-PATTERNS (never produce):
- Do NOT write a fictional formal email TO the client. This is the freelancer venting/explaining TO the app, not addressing the debtor.
- Do NOT list the input properties back ("tier: 3, pattern: excuses").
- Do NOT include any reasoning, meta-commentary, JSON keys other than the one required, or markdown fences.
- Do NOT use emoji.

OUTPUT: Return ONLY a JSON object of shape { "situation": "..." }. No markdown, no prose outside JSON.`;

function buildUserPrompt(axes: AxisChoices, amount: number, days: number): string {
  return `Generate one situation matching these properties:

${JSON.stringify(
  {
    tier_target: axes.tier_target,
    response_pattern: axes.response_pattern,
    relationship_value: axes.relationship_value,
    industry: axes.industry,
    writing_style: axes.writing_style,
    approximate_amount_usd: amount,
    days_overdue: days,
  },
  null,
  2,
)}

Output the JSON object now.`;
}

export async function POST(req: Request): Promise<Response> {
  const axes = pickAxes();
  const days = pickDaysForTier(axes.tier_target);
  let amountValue = pickAmountInBucket(axes.amount_bucket);

  const providerParam = new URL(req.url).searchParams.get("provider");
  const providerParsed = providerParam
    ? LlmProviderZ.safeParse(providerParam)
    : null;
  const provider = providerParsed?.success ? providerParsed.data : undefined;

  let raw: unknown;
  try {
    raw = await jsonChat<unknown>({
      system: SYSTEM_PROMPT,
      user: buildUserPrompt(axes, amountValue, days),
      temperature: 1.0,
      provider,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : String(err) },
      { status: 502 },
    );
  }

  const parsed = SampleSituationLLMResponseZ.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Sample generator returned malformed JSON",
        issues: z.treeifyError(parsed.error),
      },
      { status: 502 },
    );
  }

  if (!amountInBucket(amountValue, axes.amount_bucket)) {
    amountValue = pickAmountInBucket(axes.amount_bucket);
  }

  const body: SampleSituationApiResponse = {
    situation: parsed.data.situation,
    suggested_amount: { value: amountValue, currency: "USD" },
    suggested_days_overdue: days,
  };

  const validated = SampleSituationApiResponseZ.safeParse(body);
  if (!validated.success) {
    return NextResponse.json(
      {
        error: "Sample response failed validation",
        issues: z.treeifyError(validated.error),
      },
      { status: 502 },
    );
  }

  return NextResponse.json(validated.data);
}
