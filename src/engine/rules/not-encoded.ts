/**
 * Rule types the narrow engine (B3) does not evaluate yet. A vaccine whose recommendation depends on
 * one of them gets "information missing" with a place to check, never a guessed status.
 */
import type { Rule, RuleType } from "@/lib/contracts";
import type { RuleOutcome } from "../types";

export const NOT_ENCODED_TYPES: readonly RuleType[] = [
  "exposure",
  "interval",
  "dose_count",
  "product_transition",
  "pregnancy_window",
];

export function isNotEncoded(rule: Rule): boolean {
  return NOT_ENCODED_TYPES.includes(rule.type);
}

export function evaluateNotEncoded(rule: Rule): RuleOutcome<null> {
  return { ruleId: rule.id, applies: "unknown", value: null, steps: [], citations: rule.citations };
}
