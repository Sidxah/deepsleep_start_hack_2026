/**
 * conditions.ts: three-valued tests of rule conditions on the patient's facts.
 * A fact that was not entered is "unknown": the engine never turns it into "no" silently. A verdict
 * computed with an unknown fact is listed with a follow-up question when the answer could change it.
 */
import type { ClinicalValues, PatientInput, RuleCondition, SituationFlag } from "@/lib/contracts";

/** true, false, or "unknown" when the fact was not entered. */
export type Tri = boolean | "unknown";

export interface Facts {
  input: PatientInput;
  /** Completed years on the evaluation date (null = not entered). */
  age: number | null;
}

const CLINICAL_KEYS: readonly (keyof ClinicalValues)[] = [
  "nyhaClass",
  "goldStage",
  "gfrMlMin",
  "cd4PerMicroL",
  "bmi",
  "hba1cPercent",
  "prednisoloneMgPerDay",
];

function isClinicalKey(fact: string): fact is keyof ClinicalValues {
  return (CLINICAL_KEYS as readonly string[]).includes(fact);
}

/** The value of one fact, or null when it is unknown. Situation flags give "yes" or "no". */
export function factValue(fact: RuleCondition["fact"], facts: Facts): string | number | null {
  const { input, age } = facts;
  switch (fact) {
    case "ageYears":
      return age;
    case "pharmacyCanton":
      return input.pharmacyCanton;
    case "residenceCanton":
      return input.residenceCanton;
    case "indication":
      return input.indication;
    case "hasVaccinationRecord":
      return input.hasVaccinationRecord === "unknown" ? null : input.hasVaccinationRecord;
    default:
      break;
  }
  if (isClinicalKey(fact)) return input.clinical[fact] ?? null;
  const answer = input.situations[fact as SituationFlag] ?? "unknown";
  return answer === "unknown" ? null : answer;
}

/** Rule rows may write a yes/no fact as "yes"/"no" or as true/false. */
function normalise(value: string | number | boolean): string | number {
  if (value === true) return "yes";
  if (value === false) return "no";
  return value;
}

export function testCondition(condition: RuleCondition, facts: Facts): Tri {
  const actual = factValue(condition.fact, facts);
  if (actual === null) return "unknown";
  const expected = condition.value;
  switch (condition.op) {
    case "==":
      return !Array.isArray(expected) && actual === normalise(expected);
    case "!=":
      return Array.isArray(expected) || actual !== normalise(expected);
    case ">=":
      return typeof actual === "number" && typeof expected === "number" ? actual >= expected : "unknown";
    case "<":
      return typeof actual === "number" && typeof expected === "number" ? actual < expected : "unknown";
    case "in":
      return Array.isArray(expected) && expected.includes(String(actual));
    case "not_in":
      return !(Array.isArray(expected) && expected.includes(String(actual)));
  }
}

export interface ConditionSummary {
  result: Tri;
  matched: RuleCondition[];
  unknown: RuleCondition[];
}

/** True when one condition holds; "unknown" when none holds but one is unknown. */
export function anyOf(conditions: RuleCondition[], facts: Facts): ConditionSummary {
  const matched: RuleCondition[] = [];
  const unknown: RuleCondition[] = [];
  for (const condition of conditions) {
    const outcome = testCondition(condition, facts);
    if (outcome === true) matched.push(condition);
    else if (outcome === "unknown") unknown.push(condition);
  }
  const result: Tri = matched.length > 0 ? true : unknown.length > 0 ? "unknown" : false;
  return { result, matched, unknown };
}

/** True when every condition holds; false when one fails; "unknown" otherwise. An empty list holds. */
export function allOf(conditions: RuleCondition[], facts: Facts): ConditionSummary {
  const matched: RuleCondition[] = [];
  const unknown: RuleCondition[] = [];
  let failed = false;
  for (const condition of conditions) {
    const outcome = testCondition(condition, facts);
    if (outcome === true) matched.push(condition);
    else if (outcome === "unknown") unknown.push(condition);
    else failed = true;
  }
  const result: Tri = failed ? false : unknown.length > 0 ? "unknown" : true;
  return { result, matched, unknown };
}

/** Age inside [min, maxExclusive). "unknown" when the age was not entered and a bound exists. */
export function ageInBand(age: number | null, min: number | null, maxExclusive: number | null): Tri {
  if (min === null && maxExclusive === null) return true;
  if (age === null) return "unknown";
  return (min === null || age >= min) && (maxExclusive === null || age < maxExclusive);
}
