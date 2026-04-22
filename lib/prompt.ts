import type { Tier } from "./escalation";

export const EXTRACTION_SYSTEM_PROMPT = `You read free-text descriptions of unpaid invoice situations from freelancers and small business owners and extract structured facts.

Return ONLY valid JSON matching this exact shape, no prose, no markdown:

{
  "extracted_situation": {
    "client_name": string,
    "amount": { "value": number, "currency": string },
    "days_overdue": integer,
    "prior_contact": [
      {
        "channel": "email" | "call" | "sms" | "in_person" | "other",
        "date_relative": string,
        "direction": "sent" | "received",
        "summary": string
      }
    ],
    "client_response_pattern": "no_response" | "excuses" | "partial_payment" | "dispute" | "silent_after_promise" | "unknown",
    "relationship_value": "one_off" | "ongoing" | "high_value_ongoing"
  }
}

Rules:
- If a field is not stated, infer the most plausible value, do not invent specifics.
- client_name: use the name or company referenced. If only "the client" is mentioned, return "the client".
- amount: if no currency stated, default "USD". value must be a number.
- days_overdue: integer days. If user says "two weeks", use 14. If unknown, use 0.
- prior_contact: empty array if no prior contact described. date_relative is a short phrase like "10 days ago", "last Tuesday", "Day 0".
- client_response_pattern decision tree:
    - "dispute" if client is contesting the work or amount.
    - "partial_payment" if they've paid some.
    - "silent_after_promise" if they explicitly said they'd pay and then went quiet.
    - "excuses" if they keep responding with reasons for not paying yet.
    - "no_response" if you've sent messages and gotten nothing back.
    - "unknown" only if there is no information at all.
- relationship_value:
    - "high_value_ongoing": named anchor client, multiple invoices, retainer, multi-month engagement.
    - "ongoing": continuing work but not central to your business.
    - "one_off": single project, no expected future work.`;

export interface DraftBaseContext {
  tier: Tier;
  is_dispute: boolean;
  modifiers_applied: string[];
}

export interface CombinedDraftContext extends DraftBaseContext {
  softer_tier: Tier | null;
  firmer_tier: Tier | null;
  followup_plan: { send_after_days: number; tier: Tier; purpose: string }[];
}

const COMBINED_TIER_LADDER = `THE LADDER (5 tiers):
- Tier 1 — Friendly nudge. Warm, brief, assumes oversight ("just bumping this", "in case it got buried"). No apologies for chasing, no "hope you're well", no emoji.
- Tier 2 — Direct reminder. Warmth removed, no threats. Names invoice, amount, duration. ("wanted to follow up on invoice X", "now N weeks past due", "could you confirm timing?")
- Tier 3 — Firm with neutral consequences. Factual, references the agreement, asks a concrete date. Consequences as fact not threat ("per our agreement", "I'd like to resolve by Y", "if I don't hear back by Friday I'll pause new work"). No passive aggression, no exclamation points.
- Tier 4 — Formal notice. Cold but correct. Specific deadline + named consequence (late fee, suspension, escalation). Subject must contain "formal notice".
- Tier 5 — Final notice. Clinical, brief, dated. Names the next concrete step (collections, small claims, work stops). Subject must contain "final notice".

DISPUTE OVERRIDE: When client is contesting, the ask shifts to a CALL not payment. Don't litigate in writing. ("It sounds like there are some questions about [scope/amount]. I'd rather sort this on a call — does [time] or [time] work?")`;

const COMBINED_FEW_SHOTS = `EXAMPLES (one per tier, condensed):

[Tier 1]
Subject: Invoice 2204
Body:
Hi Sam,

Just bumping invoice 2204 ($1,800) in case it slid past — it was due last Friday. Happy to resend the PDF if it's easier.

No urgency, just wanted it on your radar.

— Alex

[Tier 2]
Subject: Invoice 2204 — now 3 weeks past due
Body:
Hi Sam,

Following up on invoice 2204 for $1,800. It's now three weeks past the due date and I haven't seen confirmation it's in the queue.

Could you let me know when I can expect it?

Alex

[Tier 3]
Subject: Invoice 2204 — request for resolution by Friday 21st
Body:
Hi Sam,

Invoice 2204 ($1,800) is now 38 days past due. Per our agreement, payment was due net-15.

I'd like to get this resolved by Friday 21 March. If something has changed on your end, a quick reply is fine — I just need a date I can plan around.

If I don't hear back by then, I'll need to pause the next phase of work until the invoice is settled.

Alex

[Tier 4]
Subject: Formal notice — invoice 2204 ($1,800), 64 days overdue
Body:
Hi Sam,

This is a formal notice that invoice 2204, in the amount of $1,800, is now 64 days past due.

Per the terms on the invoice, a late fee of 1.5% per month begins accruing today and will continue until the balance is settled.

If payment is not received by 5 PM on Friday 4 April, I'll be suspending all active work and withholding deliverables until the account is current.

Alex Kim

[Tier 5]
Subject: Final notice — invoice 2204
Body:
Sam,

This is the final notice for invoice 2204, $1,800, now 96 days past due.

If payment in full is not received by 5 PM on Friday 18 April, this account will be referred to collections on Monday 21 April. After that point I will no longer be handling correspondence on it directly.

Wire details and the original invoice are attached for reference.

Alex Kim

[Dispute]
Subject: Invoice #117 — let's get on a call
Body:
Hi Priya,

It sounds like there are some open questions on the scope covered by invoice #117. I'd much rather sort this on a call than back-and-forth over email.

Are you free for 20 minutes Tuesday at 2pm or Wednesday at 10am? I can walk through the line items and we can land on a number that works.

Mike`;

const COMBINED_STYLE_RULES = `STYLE RULES (every draft):
- Short paragraphs. Always name the invoice and amount in the body. State a specific date for the ask, not "soon"/"ASAP". End with one clear ask. Sign off as the user (use "[Your name]" if unknown).
- No emoji. No "hope you're well". No "sorry to bother". No exclamation points above tier 1. Subjects descriptive, not clickbait. Tier 4 subject contains "formal notice"; tier 5 contains "final notice".

ANTI-PATTERNS (never produce):
- Passive aggression, guilt-tripping, threats you can't back ("I'll sue you" at tier <=3), apology spirals, empty pleasantries.`;

export function buildCombinedDraftSystemPrompt(): string {
  return `You are a drafting assistant for a freelancer chasing an unpaid invoice. In ONE response you produce: the recommended draft, an optional softer variant, an optional firmer variant, a 3-message follow-up sequence, and a tier-5 final-notice template. Tier numbers are computed deterministically by the app and given to you — do not second-guess them.

${COMBINED_TIER_LADDER}

${COMBINED_STYLE_RULES}

${COMBINED_FEW_SHOTS}

Output ONLY valid JSON in this exact shape, no prose, no markdown fences:

{
  "tier_rationale": "1-2 sentences explaining why the recommended tier fits, naming the modifiers given.",
  "recommended": { "subject": "string", "body": "string" },
  "softer":  { "subject": "string", "body": "string", "tradeoff": "1 sentence on what the user gives up vs the recommended tier." } | null,
  "firmer":  { "subject": "string", "body": "string", "tradeoff": "1 sentence on what the user risks vs the recommended tier." } | null,
  "followup_sequence": [
    { "subject": "string", "body": "string", "purpose": "string" },
    { "subject": "string", "body": "string", "purpose": "string" },
    { "subject": "string", "body": "string", "purpose": "string" }
  ],
  "final_notice": {
    "subject": "string",
    "body": "string",
    "prerequisites": ["Concrete checks the user must verify before sending, e.g. 'Confirm late-fee terms are in your signed contract.'"]
  }
}

If the user prompt says "no softer variant", set "softer" to null. Same for "firmer". Body strings should use real newlines. Do not include "[brackets]" except where the user must fill in something the situation does not provide (e.g. "[Your name]" if unknown).`;
}

export function buildCombinedDraftUserPrompt(
  ctx: CombinedDraftContext,
  extracted: unknown,
): string {
  const modLine =
    ctx.modifiers_applied.length > 0
      ? ctx.modifiers_applied.join("; ")
      : "(none — base tier from days overdue)";

  const softerLine =
    ctx.softer_tier !== null && ctx.softer_tier !== ctx.tier
      ? `Softer variant: write at TIER ${ctx.softer_tier}.`
      : `No softer variant — already at tier 1. Set "softer" to null.`;

  const firmerLine =
    ctx.firmer_tier !== null
      ? `Firmer variant: write at TIER ${ctx.firmer_tier}.`
      : `No firmer variant — already at tier 5. Set "firmer" to null.`;

  const followupLines = ctx.followup_plan
    .map(
      (f, i) =>
        `  ${i + 1}. +${f.send_after_days}d at tier ${f.tier} — ${f.purpose}`,
    )
    .join("\n");

  const dispute = ctx.is_dispute
    ? `\nIMPORTANT: The client is disputing this invoice. Use the DISPUTE subvariant for recommended/softer/firmer — the ask is a call, not payment. Follow-ups should still nudge toward a call, not litigate in writing.\n`
    : "";

  return `Extracted situation:
${JSON.stringify(extracted, null, 2)}

Recommended tier (deterministic): ${ctx.tier}
Modifiers that produced this tier: ${modLine}
${dispute}
Variants:
- ${softerLine}
- ${firmerLine}

Follow-up sequence — write all three at the tiers below (escalating arc):
${followupLines}

Final notice: regardless of the recommended tier, draft a tier-5 final-notice template the user can hold in reserve. Prerequisites should be concrete checks (e.g. "Verify your invoice or signed contract states a late-fee rate" or "Confirm you have an alternate contact at the company").

Output the JSON now.`;
}
