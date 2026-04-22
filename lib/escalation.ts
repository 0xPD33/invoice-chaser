export type Tier = 1 | 2 | 3 | 4 | 5;

export type ResponsePattern =
  | "no_response"
  | "excuses"
  | "partial_payment"
  | "dispute"
  | "silent_after_promise"
  | "unknown";

export type RelationshipValue = "one_off" | "ongoing" | "high_value_ongoing";

export type TonePreference =
  | "i_hate_confrontation"
  | "neutral"
  | "ready_to_escalate";

export interface EscalationInput {
  days_overdue: number;
  prior_contact_count: number;
  response_pattern: ResponsePattern;
  relationship_value: RelationshipValue;
  user_tone_preference: TonePreference;
}

export interface EscalationResult {
  tier: Tier;
  base_tier: Tier;
  modifiers_applied: string[];
  is_dispute_override: boolean;
  subvariant: "default" | "dispute";
}

function clampTier(n: number): Tier {
  if (n < 1) return 1;
  if (n > 5) return 5;
  return n as Tier;
}

function baseTierFromDays(days: number): Tier {
  if (days <= 14) return 1;
  if (days <= 30) return 2;
  if (days <= 60) return 3;
  if (days <= 90) return 4;
  return 5;
}

export function computeEscalation(input: EscalationInput): EscalationResult {
  if (input.response_pattern === "dispute") {
    return {
      tier: 2,
      base_tier: baseTierFromDays(Math.max(0, input.days_overdue)),
      modifiers_applied: [
        "override: dispute detected — defer to a call before further chase",
      ],
      is_dispute_override: true,
      subvariant: "dispute",
    };
  }

  const days = Math.max(0, input.days_overdue);
  const base = baseTierFromDays(days);
  let working = base as number;
  const modifiers: string[] = [];

  if (
    input.prior_contact_count >= 2 &&
    input.response_pattern === "no_response"
  ) {
    working += 1;
    modifiers.push("+1: 2+ prior messages with no response");
  }

  if (input.response_pattern === "silent_after_promise") {
    working += 1;
    modifiers.push("+1: silent after promise to pay");
  }

  if (
    input.response_pattern === "excuses" &&
    input.prior_contact_count >= 2
  ) {
    working += 1;
    modifiers.push("+1: pattern of excuses across 2+ contacts");
  }

  if (
    input.relationship_value === "high_value_ongoing" &&
    days < 45
  ) {
    working -= 1;
    modifiers.push("-1: high-value ongoing relationship, still early");
  }

  if (input.user_tone_preference === "i_hate_confrontation") {
    working -= 1;
    modifiers.push("-1: user prefers to avoid confrontation");
  }

  if (input.user_tone_preference === "ready_to_escalate") {
    working += 1;
    modifiers.push("+1: user is ready to escalate");
  }

  const finalTier = clampTier(working);

  return {
    tier: finalTier,
    base_tier: base,
    modifiers_applied: modifiers,
    is_dispute_override: false,
    subvariant: "default",
  };
}

export function softerTier(tier: Tier): Tier {
  return clampTier(tier - 1);
}

export function firmerTier(tier: Tier): Tier | null {
  if (tier === 5) return null;
  return clampTier(tier + 1);
}

export interface FollowupSlot {
  send_after_days: 7 | 14 | 30;
  tier: Tier;
  purpose: string;
}

export function followupSequence(tier: Tier): FollowupSlot[] {
  return [
    {
      send_after_days: 7,
      tier,
      purpose: "Same-tier nudge from a different angle",
    },
    {
      send_after_days: 14,
      tier: clampTier(tier + 1),
      purpose: "Step up — name the overdue duration",
    },
    {
      send_after_days: 30,
      tier: clampTier(tier + 2),
      purpose: "Pre-final escalation — concrete next step",
    },
  ];
}

export const TIER_LABELS: Record<Tier, string> = {
  1: "Friendly nudge",
  2: "Direct reminder",
  3: "Firm with consequences",
  4: "Formal notice",
  5: "Final notice",
};
