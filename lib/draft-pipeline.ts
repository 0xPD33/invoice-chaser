import {
  computeEscalation,
  followupSequence,
  softerTier,
  firmerTier,
} from "@/lib/escalation";
import {
  buildCombinedDraftSystemPrompt,
  buildCombinedDraftUserPrompt,
  EXTRACTION_SYSTEM_PROMPT,
} from "@/lib/prompt";
import { jsonChat } from "@/lib/llm";
import {
  CombinedDraftResponseZ,
  DraftResponseZ,
  ExtractedSituationZ,
  ExtractionResponseZ,
  type DraftRequest,
  type DraftResponse,
  type ExtractedSituation,
} from "@/lib/schema";
import { z } from "zod";

export interface PipelineSuccess {
  ok: true;
  data: DraftResponse;
}

export interface PipelineFailure {
  ok: false;
  error: string;
  status: number;
  issues?: unknown;
}

export type PipelineResult = PipelineSuccess | PipelineFailure;

export async function runDraftPipeline(
  input: DraftRequest,
): Promise<PipelineResult> {
  const provider = input.provider;
  let extracted: ExtractedSituation;
  try {
    const userPrompt = buildExtractionUserPrompt(input);
    const raw = await jsonChat<unknown>({
      system: EXTRACTION_SYSTEM_PROMPT,
      user: userPrompt,
      temperature: 0.2,
      provider,
    });
    const ex = ExtractionResponseZ.safeParse(raw);
    if (!ex.success) {
      const direct = ExtractedSituationZ.safeParse(raw);
      if (!direct.success) {
        return {
          ok: false,
          error: "Extraction returned malformed JSON",
          status: 502,
          issues: z.treeifyError(ex.error),
        };
      }
      extracted = direct.data;
    } else {
      extracted = ex.data.extracted_situation;
    }
  } catch (err) {
    return { ok: false, error: errMessage(err), status: 502 };
  }

  if (input.amount) extracted.amount = input.amount;
  if (typeof input.days_overdue === "number") {
    extracted.days_overdue = input.days_overdue;
  }
  if (input.override_extraction) {
    extracted = { ...extracted, ...input.override_extraction } as ExtractedSituation;
    const recheck = ExtractedSituationZ.safeParse(extracted);
    if (!recheck.success) {
      return {
        ok: false,
        error: "Override produced invalid extracted situation",
        status: 400,
      };
    }
    extracted = recheck.data;
  }

  const tone = input.user_tone_preference ?? "neutral";
  const escalation = computeEscalation({
    days_overdue: extracted.days_overdue,
    prior_contact_count: extracted.prior_contact.length,
    response_pattern: extracted.client_response_pattern,
    relationship_value: extracted.relationship_value,
    user_tone_preference: tone,
  });

  const sTier = softerTier(escalation.tier);
  const fTier = firmerTier(escalation.tier);
  const followups = followupSequence(escalation.tier);

  let draftRaw: unknown;
  try {
    draftRaw = await jsonChat<unknown>({
      system: buildCombinedDraftSystemPrompt(),
      user: buildCombinedDraftUserPrompt(
        {
          tier: escalation.tier,
          is_dispute: escalation.is_dispute_override,
          modifiers_applied: escalation.modifiers_applied,
          softer_tier: sTier !== escalation.tier ? sTier : null,
          firmer_tier: fTier,
          followup_plan: followups,
        },
        extracted,
      ),
      temperature: 0.7,
      provider,
    });
  } catch (err) {
    return { ok: false, error: errMessage(err), status: 502 };
  }

  const draft = CombinedDraftResponseZ.safeParse(draftRaw);
  if (!draft.success) {
    return {
      ok: false,
      error: "Combined draft returned malformed JSON",
      status: 502,
      issues: z.treeifyError(draft.error),
    };
  }

  const followup_sequence = draft.data.followup_sequence.map((fu, i) => ({
    ...fu,
    send_after_days: followups[i].send_after_days,
    tier: followups[i].tier,
  }));

  const response = {
    extracted_situation: extracted,
    computed_tier: escalation.tier,
    tier_modifiers_applied: escalation.modifiers_applied,
    tier_rationale: draft.data.tier_rationale,
    recommended: draft.data.recommended,
    softer: draft.data.softer,
    firmer: draft.data.firmer,
    followup_sequence,
    final_notice: draft.data.final_notice,
  };

  const final = DraftResponseZ.safeParse(response);
  if (!final.success) {
    return {
      ok: false,
      error: "Final response failed validation",
      status: 502,
      issues: z.treeifyError(final.error),
    };
  }
  return { ok: true, data: final.data };
}

function buildExtractionUserPrompt(input: DraftRequest): string {
  const hints: string[] = [];
  if (input.amount) {
    hints.push(
      `User-provided amount: ${input.amount.value} ${input.amount.currency}`,
    );
  }
  if (typeof input.days_overdue === "number") {
    hints.push(`User-provided days overdue: ${input.days_overdue}`);
  }
  if (input.user_tone_preference) {
    hints.push(`User tone preference: ${input.user_tone_preference}`);
  }
  return `Free-text situation:
"""
${input.situation}
"""

${hints.length ? `Known facts (use these as ground truth):\n${hints.join("\n")}\n` : ""}
Extract and return JSON now.`;
}

function errMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  return String(err);
}
