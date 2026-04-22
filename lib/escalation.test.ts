import { describe, expect, test } from "bun:test";
import {
  computeEscalation,
  followupSequence,
  firmerTier,
  softerTier,
  type EscalationInput,
} from "./escalation";

const baseInput: EscalationInput = {
  days_overdue: 0,
  prior_contact_count: 0,
  response_pattern: "unknown",
  relationship_value: "ongoing",
  user_tone_preference: "neutral",
};

describe("base tier table", () => {
  test("0-14 days -> tier 1", () => {
    expect(computeEscalation({ ...baseInput, days_overdue: 0 }).tier).toBe(1);
    expect(computeEscalation({ ...baseInput, days_overdue: 14 }).tier).toBe(1);
  });

  test("15-30 days -> tier 2", () => {
    expect(computeEscalation({ ...baseInput, days_overdue: 15 }).tier).toBe(2);
    expect(computeEscalation({ ...baseInput, days_overdue: 30 }).tier).toBe(2);
  });

  test("31-60 days -> tier 3", () => {
    expect(computeEscalation({ ...baseInput, days_overdue: 31 }).tier).toBe(3);
    expect(computeEscalation({ ...baseInput, days_overdue: 60 }).tier).toBe(3);
  });

  test("61-90 days -> tier 4", () => {
    expect(computeEscalation({ ...baseInput, days_overdue: 61 }).tier).toBe(4);
    expect(computeEscalation({ ...baseInput, days_overdue: 90 }).tier).toBe(4);
  });

  test("91+ days -> tier 5", () => {
    expect(computeEscalation({ ...baseInput, days_overdue: 91 }).tier).toBe(5);
    expect(computeEscalation({ ...baseInput, days_overdue: 365 }).tier).toBe(5);
  });
});

describe("modifiers", () => {
  test("+1 for 2+ prior + no_response", () => {
    const r = computeEscalation({
      ...baseInput,
      days_overdue: 20,
      prior_contact_count: 2,
      response_pattern: "no_response",
    });
    expect(r.tier).toBe(3);
    expect(r.modifiers_applied.some((m) => m.includes("no response"))).toBe(true);
  });

  test("+1 for silent_after_promise", () => {
    const r = computeEscalation({
      ...baseInput,
      days_overdue: 20,
      response_pattern: "silent_after_promise",
    });
    expect(r.tier).toBe(3);
  });

  test("+1 for excuses with 2+ prior", () => {
    const r = computeEscalation({
      ...baseInput,
      days_overdue: 35,
      prior_contact_count: 3,
      response_pattern: "excuses",
    });
    expect(r.tier).toBe(4);
  });

  test("-1 for high_value_ongoing under 45 days", () => {
    const r = computeEscalation({
      ...baseInput,
      days_overdue: 35,
      relationship_value: "high_value_ongoing",
    });
    expect(r.tier).toBe(2);
  });

  test("high_value_ongoing softener does NOT apply at 45+ days", () => {
    const r = computeEscalation({
      ...baseInput,
      days_overdue: 50,
      relationship_value: "high_value_ongoing",
    });
    expect(r.tier).toBe(3);
  });

  test("-1 for i_hate_confrontation", () => {
    const r = computeEscalation({
      ...baseInput,
      days_overdue: 35,
      user_tone_preference: "i_hate_confrontation",
    });
    expect(r.tier).toBe(2);
  });

  test("+1 for ready_to_escalate", () => {
    const r = computeEscalation({
      ...baseInput,
      days_overdue: 20,
      user_tone_preference: "ready_to_escalate",
    });
    expect(r.tier).toBe(3);
  });
});

describe("clamping", () => {
  test("clamps low when multiple softeners stack at tier 1", () => {
    const r = computeEscalation({
      ...baseInput,
      days_overdue: 5,
      relationship_value: "high_value_ongoing",
      user_tone_preference: "i_hate_confrontation",
    });
    expect(r.tier).toBe(1);
  });

  test("clamps high at tier 5", () => {
    const r = computeEscalation({
      ...baseInput,
      days_overdue: 100,
      prior_contact_count: 5,
      response_pattern: "no_response",
      user_tone_preference: "ready_to_escalate",
    });
    expect(r.tier).toBe(5);
  });
});

describe("dispute override", () => {
  test("dispute always returns tier 2 with subvariant", () => {
    const r = computeEscalation({
      ...baseInput,
      days_overdue: 120,
      prior_contact_count: 4,
      response_pattern: "dispute",
    });
    expect(r.tier).toBe(2);
    expect(r.subvariant).toBe("dispute");
    expect(r.is_dispute_override).toBe(true);
  });
});

describe("variants", () => {
  test("softerTier clamps at 1", () => {
    expect(softerTier(1)).toBe(1);
    expect(softerTier(3)).toBe(2);
  });

  test("firmerTier returns null at tier 5", () => {
    expect(firmerTier(5)).toBeNull();
    expect(firmerTier(3)).toBe(4);
  });
});

describe("followup sequence", () => {
  test("3 messages at +7 / +14 / +30 days", () => {
    const seq = followupSequence(2);
    expect(seq).toHaveLength(3);
    expect(seq[0].send_after_days).toBe(7);
    expect(seq[1].send_after_days).toBe(14);
    expect(seq[2].send_after_days).toBe(30);
  });

  test("escalates by +0/+1/+2 with clamp", () => {
    const seq = followupSequence(2);
    expect(seq[0].tier).toBe(2);
    expect(seq[1].tier).toBe(3);
    expect(seq[2].tier).toBe(4);

    const high = followupSequence(4);
    expect(high[0].tier).toBe(4);
    expect(high[1].tier).toBe(5);
    expect(high[2].tier).toBe(5);
  });
});
