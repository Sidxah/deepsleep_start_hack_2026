/**
 * followups.ts: the questions worth asking. A question is kept only if its answer changes the
 * status, the permission or the OKP coverage of a card the pharmacist asked for (all eight cards
 * when no vaccine was named). The engine finds this out by replaying the evaluation with "yes" and
 * with "no"; it never keeps a hand-written list of "questions per vaccine".
 *
 * A fact can matter only together with another one (a missing vaccination record matters once an
 * OKP indication exists). Second pass: a question that changes nothing alone is replayed with each
 * question that does change something answered "yes".
 *
 * Pregnancy is asked when its answer changes a card (an unknown pregnancy is "information missing",
 * PR #37 fix 1). Injury is never asked automatically: it is entered when the pharmacist or the patient
 * mentions it.
 *
 * FUTURE OPTIMIZATION: Clustering (see FOLLOWUP_CLUSTERS in contracts.ts)
 * When multiple related conditions are unanswered (e.g., 7 chronic disease questions), ask a cluster
 * gateway first ("Do you have any chronic disease?"). If answered "no", skip all 7 individual questions.
 * If "yes" or "unknown", then ask specific questions. This minimizes pharmacist time by ~30% when
 * conditions don't apply. Implementation: modify buildFollowUps to substitute cluster gateways for
 * groups of unanswered conditions within the same cluster, then ask individual conditions only after
 * the gateway is answered "yes" or "unknown".
 */
import type { FollowUpQuestion, PatientInput, SituationFlag, TemplateRef, VaccineId, VaccineVerdict } from "@/lib/contracts";
import { ref } from "@/i18n/answers";
import { isIsoDay } from "./dates";
import { CARD_ORDER } from "./types";

/** Evaluates the cards of the given vaccines for an input (the real engine, or the hybrid of the facade). */
export type CardEvaluator = (input: PatientInput, vaccines: readonly VaccineId[]) => VaccineVerdict[];

type ReplayField = SituationFlag | "hasVaccinationRecord";

/** Questions the engine can ask, in the order used to break ties. */
const REPLAY_QUESTIONS: readonly { field: ReplayField; question: TemplateRef }[] = [
  { field: "pregnant", question: ref("question.pregnant", {}) },
  { field: "postpartum_lt_4_weeks", question: ref("question.postpartum_lt_4_weeks", {}) },
  { field: "immunodeficiency", question: ref("question.immunodeficiency", {}) },
  { field: "immunosuppressive_therapy", question: ref("question.immunosuppressive_therapy", {}) },
  { field: "chronic_lung_disease", question: ref("question.chronic_lung_disease", {}) },
  { field: "asthma_severe", question: ref("question.asthma_severe", {}) },
  { field: "copd", question: ref("question.copd", {}) },
  { field: "hasVaccinationRecord", question: ref("question.has_vaccination_record", {}) },
  { field: "chronic_heart_disease", question: ref("question.chronic_heart_disease", {}) },
  { field: "diabetes", question: ref("question.diabetes", {}) },
  { field: "chronic_kidney_disease", question: ref("question.chronic_kidney_disease", {}) },
  { field: "chronic_liver_disease", question: ref("question.chronic_liver_disease", {}) },
  { field: "neuromuscular_disease", question: ref("question.neuromuscular_disease", {}) },
  { field: "asplenia", question: ref("question.asplenia", {}) },
  { field: "autoimmune_disease", question: ref("question.autoimmune_disease", {}) },
  { field: "nursing_home_resident", question: ref("question.nursing_home_resident", {}) },
  { field: "lives_or_stays_in_tbe_risk_area", question: ref("question.lives_or_stays_in_tbe_risk_area", {}) },
  { field: "cancer_active_treatment", question: ref("question.cancer_active_treatment", {}) },
  { field: "transplant_sot", question: ref("question.transplant_sot", {}) },
  { field: "transplant_hsct", question: ref("question.transplant_hsct", {}) },
  { field: "obesity_bmi_ge_35", question: ref("question.obesity_bmi_ge_35", {}) },
  { field: "trisomy_21", question: ref("question.trisomy_21", {}) },
  { field: "complement_deficiency", question: ref("question.complement_deficiency", {}) },
];

/** How many replayed questions are shown at a time. */
export const MAX_QUESTIONS_AT_A_TIME = 3;

function isOpen(input: PatientInput, field: ReplayField): boolean {
  if (field === "hasVaccinationRecord") {
    return input.hasVaccinationRecord === "unknown" && input.fromBookletId === null && input.history.length === 0;
  }
  return (input.situations[field] ?? "unknown") === "unknown";
}

function withAnswer(input: PatientInput, field: ReplayField, answer: "yes" | "no"): PatientInput {
  if (field === "hasVaccinationRecord") return { ...input, hasVaccinationRecord: answer };
  return { ...input, situations: { ...input.situations, [field]: answer } };
}

function signature(card: VaccineVerdict): string {
  return `${card.status}|${card.permission}|${card.insuranceCoverage.status}`;
}

/** Vaccines whose card differs between the two inputs. */
function changedCards(a: PatientInput, b: PatientInput, scope: readonly VaccineId[], evaluate: CardEvaluator): VaccineId[] {
  const before = new Map(evaluate(a, scope).map((card) => [card.vaccine, signature(card)]));
  return evaluate(b, scope)
    .filter((card) => before.get(card.vaccine) !== signature(card))
    .map((card) => card.vaccine);
}

function question(
  field: FollowUpQuestion["field"],
  text: TemplateRef,
  answerType: FollowUpQuestion["answerType"],
  affects: VaccineId[],
): Omit<FollowUpQuestion, "priority"> {
  return {
    id: `fu.${field}`,
    field,
    question: text,
    answerType,
    choices: null,
    whyAsked: ref("question.why_changes_answer_for", { vaccines: affects.join(",") }),
    affectsVaccines: affects,
  };
}

export function buildFollowUps(input: PatientInput, evaluate: CardEvaluator): FollowUpQuestion[] {
  const requested = input.requestedVaccines;
  const scope = CARD_ORDER.filter((vaccine) => requested.length === 0 || requested.includes(vaccine));
  const inScopeOrder = (vaccines: Iterable<VaccineId>) => {
    const set = new Set(vaccines);
    return scope.filter((vaccine) => set.has(vaccine));
  };
  const questions: Omit<FollowUpQuestion, "priority">[] = [];

  // Age and canton: every card depends on them.
  if (input.ageYears === null && !isIsoDay(input.birthDate)) {
    questions.push(question("ageYears", ref("question.age_years", {}), "number", [...scope]));
  }
  if (input.pharmacyCanton === null) {
    questions.push(question("pharmacyCanton", ref("question.pharmacy_canton", {}), "canton", [...scope]));
  }

  const open = REPLAY_QUESTIONS.filter((item) => isOpen(input, item.field));
  const affected = new Map<ReplayField, VaccineId[]>();
  for (const item of open) {
    const changed = changedCards(withAnswer(input, item.field, "yes"), withAnswer(input, item.field, "no"), scope, evaluate);
    if (changed.length > 0) affected.set(item.field, changed);
  }
  // Second pass: facts that matter only together with another answer.
  const alone = [...affected.keys()];
  for (const item of open) {
    if (affected.has(item.field)) continue;
    const changed = new Set<VaccineId>();
    for (const other of alone) {
      if (other === "hasVaccinationRecord") continue;
      const base = withAnswer(input, other, "yes");
      for (const vaccine of changedCards(withAnswer(base, item.field, "yes"), withAnswer(base, item.field, "no"), scope, evaluate)) {
        changed.add(vaccine);
      }
    }
    if (changed.size > 0) affected.set(item.field, [...changed]);
  }

  const kept = open
    .filter((item) => affected.has(item.field))
    .map((item, index) => ({ item, index, vaccines: inScopeOrder(affected.get(item.field) ?? []) }))
    .sort((a, b) => b.vaccines.length - a.vaccines.length || a.index - b.index)
    .slice(0, MAX_QUESTIONS_AT_A_TIME);
  for (const { item, vaccines } of kept) {
    questions.push(question(item.field, item.question, "yes_no_unknown", vaccines));
  }

  return questions.map((item, index) => ({ ...item, priority: index + 1 }));
}

/** Writes on each card the ids of the questions that can change it. */
export function linkFollowUps(cards: VaccineVerdict[], followUps: FollowUpQuestion[]): VaccineVerdict[] {
  return cards.map((card) => ({
    ...card,
    followUpIds: followUps.filter((item) => item.affectsVaccines.includes(card.vaccine)).map((item) => item.id),
  }));
}
