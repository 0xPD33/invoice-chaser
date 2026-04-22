import { z } from "zod";

export const ToneZ = z.enum([
  "i_hate_confrontation",
  "neutral",
  "ready_to_escalate",
]);

export const ResponsePatternZ = z.enum([
  "no_response",
  "excuses",
  "partial_payment",
  "dispute",
  "silent_after_promise",
  "unknown",
]);

export const RelationshipValueZ = z.enum([
  "one_off",
  "ongoing",
  "high_value_ongoing",
]);

export const PriorContactZ = z.object({
  channel: z.enum(["email", "call", "sms", "in_person", "other"]),
  date_relative: z.string(),
  direction: z.enum(["sent", "received"]),
  summary: z.string(),
});

export const AmountZ = z.object({
  value: z.number(),
  currency: z.string().min(1).max(8),
});

export const ExtractedSituationZ = z.object({
  client_name: z.string(),
  amount: AmountZ,
  days_overdue: z.number().int().nonnegative(),
  prior_contact: z.array(PriorContactZ),
  client_response_pattern: ResponsePatternZ,
  relationship_value: RelationshipValueZ,
});
export type ExtractedSituation = z.infer<typeof ExtractedSituationZ>;

export const LlmProviderZ = z.enum(["anthropic", "groq"]);
export type LlmProvider = z.infer<typeof LlmProviderZ>;

export const DraftRequestZ = z.object({
  situation: z.string().min(10),
  amount: AmountZ.optional(),
  days_overdue: z.number().int().nonnegative().optional(),
  user_tone_preference: ToneZ.optional(),
  override_extraction: ExtractedSituationZ.partial().optional(),
  provider: LlmProviderZ.optional(),
});
export type DraftRequest = z.infer<typeof DraftRequestZ>;

export const GenerateRequestZ = DraftRequestZ;
export type GenerateRequest = z.infer<typeof GenerateRequestZ>;

export const MessageZ = z.object({
  subject: z.string(),
  body: z.string(),
});

export const VariantZ = z.object({
  subject: z.string(),
  body: z.string(),
  tradeoff: z.string(),
});

export const FollowupZ = z.object({
  send_after_days: z.union([z.literal(7), z.literal(14), z.literal(30)]),
  tier: z.union([
    z.literal(1),
    z.literal(2),
    z.literal(3),
    z.literal(4),
    z.literal(5),
  ]),
  subject: z.string(),
  body: z.string(),
  purpose: z.string(),
});

export const FinalNoticeZ = z.object({
  subject: z.string(),
  body: z.string(),
  prerequisites: z.array(z.string()),
});

export const TierZ = z.union([
  z.literal(1),
  z.literal(2),
  z.literal(3),
  z.literal(4),
  z.literal(5),
]);

export const DraftResponseZ = z.object({
  extracted_situation: ExtractedSituationZ,
  computed_tier: TierZ,
  tier_modifiers_applied: z.array(z.string()),
  tier_rationale: z.string(),
  recommended: MessageZ,
  softer: VariantZ.nullable(),
  firmer: VariantZ.nullable(),
  followup_sequence: z.array(FollowupZ).length(3),
  final_notice: FinalNoticeZ,
});
export type DraftResponse = z.infer<typeof DraftResponseZ>;

export const ExtractionResponseZ = z.object({
  extracted_situation: ExtractedSituationZ,
});

const CombinedFollowupZ = z.object({
  subject: z.string(),
  body: z.string(),
  purpose: z.string(),
});

export const CombinedDraftResponseZ = z.object({
  tier_rationale: z.string(),
  recommended: MessageZ,
  softer: VariantZ.nullable(),
  firmer: VariantZ.nullable(),
  followup_sequence: z.array(CombinedFollowupZ).length(3),
  final_notice: FinalNoticeZ,
});
export type CombinedDraftResponse = z.infer<typeof CombinedDraftResponseZ>;

export const ChatSummaryZ = z.object({
  id: z.string().uuid(),
  title: z.string(),
  has_invoice: z.boolean(),
  created_at: z.string(),
  updated_at: z.string(),
});
export type ChatSummary = z.infer<typeof ChatSummaryZ>;

export const ChatZ = z.object({
  id: z.string().uuid(),
  user_id: z.string().uuid(),
  title: z.string(),
  situation: z.string(),
  amount_value: z.number().nullable(),
  amount_currency: z.string().nullable(),
  days_overdue: z.number().int().nullable(),
  user_tone_preference: z.string().nullable(),
  invoice_storage_path: z.string().nullable(),
  invoice_filename: z.string().nullable(),
  invoice_size_bytes: z.number().int().nullable(),
  invoice_extracted_fields: z.unknown().nullable(),
  invoice_extraction_warnings: z.unknown().nullable(),
  invoice_uploaded_at: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
});
export type Chat = z.infer<typeof ChatZ>;

export const ChatGenerationZ = z.object({
  id: z.string().uuid(),
  chat_id: z.string().uuid(),
  user_id: z.string().uuid(),
  situation_snapshot: z.string(),
  amount_snapshot: AmountZ.nullable(),
  days_overdue_snapshot: z.number().int().nullable(),
  tone_preference_snapshot: z.string().nullable(),
  payload: DraftResponseZ,
  created_at: z.string(),
});
export type ChatGeneration = z.infer<typeof ChatGenerationZ>;

export const ChatWithGenerationsZ = z.object({
  chat: ChatZ,
  generations: z.array(ChatGenerationZ),
  invoice_signed_url: z.string().nullable(),
});
export type ChatWithGenerations = z.infer<typeof ChatWithGenerationsZ>;

export const CreateChatRequestZ = z.object({
  title: z.string().optional(),
});
export type CreateChatRequest = z.infer<typeof CreateChatRequestZ>;

export const SampleSituationLLMResponseZ = z.object({
  situation: z.string().min(50).max(1500),
});
export type SampleSituationLLMResponse = z.infer<
  typeof SampleSituationLLMResponseZ
>;

export const SampleSituationApiResponseZ = z.object({
  situation: z.string().min(50).max(1500),
  suggested_amount: AmountZ,
  suggested_days_overdue: z.number().int().nonnegative(),
});
export type SampleSituationApiResponse = z.infer<
  typeof SampleSituationApiResponseZ
>;

export const PatchChatRequestZ = z.object({
  title: z.string().optional(),
  situation: z.string().optional(),
  amount_value: z.number().nullable().optional(),
  amount_currency: z.string().nullable().optional(),
  days_overdue: z.number().int().nullable().optional(),
  user_tone_preference: ToneZ.nullable().optional(),
});
export type PatchChatRequest = z.infer<typeof PatchChatRequestZ>;
