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
 * Order (D28): a question that decides whether a dose is due comes first. A question that only changes
 * who may give the dose or who pays is not asked for a card that is up to date or not indicated.
 *
 * Pregnancy is asked when its answer changes a card (an unknown pregnancy is "information missing",
 * PR #37 fix 1). Injury is never asked automatically: it is entered when the pharmacist or the patient
 * mentions it.
 */
import type {
  FollowUpQuestion,
  PatientInput,
  SituationFlag,
  TemplateRef,
  VaccineId,
  VaccineVerdict,
  VerdictStatus,
} from "@/lib/contracts";
import { ref } from "@/i18n/answers";
import { isIsoDay } from "./dates";
import { CARD_ORDER } from "./types";

/** Evaluates the cards of the given vaccines for an input (the real engine, or the hybrid of the facade). */
export type CardEvaluator = (input: PatientInput, vaccines: readonly VaccineId[]) => VaccineVerdict[];

type ReplayField = SituationFlag | "hasVaccinationRecord";

/** Questions the engine can ask, in the order used to break ties. */
const REPLAY_QUESTIONS: readonly { field: ReplayField; question: TemplateRef }[] = [
  { field: "pregnant", question: ref("question.pregnant", {}) },
  { field: "immunodeficiency", question: ref("question.immunodeficiency", {}) },
  { field: "chronic_lung_disease", question: ref("question.chronic_lung_disease", {}) },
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
];

/** Firm statuses without a dose to give: the conditions of the canton or of the OKP need no answer for such a card. */
const NO_DOSE_TO_GIVE: readonly VerdictStatus[] = ["up_to_date", "not_indicated"];

/** How many replayed questions are shown at a time. */
export const MAX_QUESTIONS_AT_A_TIME = 3;

function isOpen(input: PatientInput, field: ReplayField): boolean {
  if (field === "hasVaccinationRecord") {
    return input.hasVaccinationRecord === "unknown" && input.fromBookletId === null && input.history.length === 0;
  }
  return (input.situations[field] ?? "unknown") === "unknown";
}

/**
 * Facts a question names in its sentence besides its own field ("an immunodeficiency or an immunosuppressive
 * treatment?"). "No" answers them all; "yes" says only that one of them holds, so it sets the field alone.
 */
const ALSO_NAMED_IN_QUESTION: Partial<Record<SituationFlag, readonly SituationFlag[]>> = {
  immunodeficiency: ["immunosuppressive_therapy"],
};

/** Writes the answer to a yes/no question about a situation into the situations of the input. */
export function withSituationAnswer(
  situations: PatientInput["situations"],
  field: SituationFlag,
  answer: "yes" | "no" | "unknown",
): PatientInput["situations"] {
  const next = { ...situations, [field]: answer };
  if (answer === "no") {
    for (const other of ALSO_NAMED_IN_QUESTION[field] ?? []) {
      if ((next[other] ?? "unknown") === "unknown") next[other] = "no";
    }
  }
  return next;
}

function withAnswer(input: PatientInput, field: ReplayField, answer: "yes" | "no"): PatientInput {
  if (field === "hasVaccinationRecord") return { ...input, hasVaccinationRecord: answer };
  return { ...input, situations: withSituationAnswer(input.situations, field, answer) };
}

function signature(card: VaccineVerdict): string {
  return `${card.status}|${card.permission}|${card.insuranceCoverage.status}`;
}

interface Change {
  /** Vaccines whose card differs between the two inputs. */
  vaccines: VaccineId[];
  /** True when the status of a card differs (is a dose due), not only who may give it or who pays. */
  status: boolean;
}

function changedCards(a: PatientInput, b: PatientInput, scope: readonly VaccineId[], evaluate: CardEvaluator): Change {
  const before = new Map(evaluate(a, scope).map((card) => [card.vaccine, card]));
  const changed = evaluate(b, scope).filter((card) => {
    const other = before.get(card.vaccine);
    return other === undefined || signature(other) !== signature(card);
  });
  return {
    vaccines: changed.map((card) => card.vaccine),
    status: changed.some((card) => before.get(card.vaccine)?.status !== card.status),
  };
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
  const decidesStatus = new Set<ReplayField>();
  for (const item of open) {
    const changed = changedCards(withAnswer(input, item.field, "yes"), withAnswer(input, item.field, "no"), scope, evaluate);
    if (changed.vaccines.length > 0) affected.set(item.field, changed.vaccines);
    if (changed.status) decidesStatus.add(item.field);
  }
  // Second pass: facts that matter only together with another answer.
  const alone = [...affected.keys()];
  for (const item of open) {
    if (affected.has(item.field)) continue;
    const changed = new Set<VaccineId>();
    for (const other of alone) {
      if (other === "hasVaccinationRecord") continue;
      const base = withAnswer(input, other, "yes");
      const together = changedCards(withAnswer(base, item.field, "yes"), withAnswer(base, item.field, "no"), scope, evaluate);
      for (const vaccine of together.vaccines) changed.add(vaccine);
      if (together.status) decidesStatus.add(item.field);
    }
    if (changed.size > 0) affected.set(item.field, [...changed]);
  }

  // A question that only changes who may give the dose or who pays is dropped when no dose is to be given
  // on any of its cards (up to date, or not indicated): its answer would change nothing the pharmacist does.
  const noDose = new Set(evaluate(input, scope).filter((card) => NO_DOSE_TO_GIVE.includes(card.status)).map((card) => card.vaccine));
  const worthAsking = (field: ReplayField) =>
    decidesStatus.has(field) || (affected.get(field) ?? []).some((vaccine) => !noDose.has(vaccine));

  const kept = open
    .filter((item) => affected.has(item.field) && worthAsking(item.field))
    .map((item, index) => ({ item, index, vaccines: inScopeOrder(affected.get(item.field) ?? []) }))
    // A question that decides whether a dose is due comes before one that only changes who may give it or who pays:
    // the general conditions of a canton would otherwise push the deciding question out of the first batch.
    .sort(
      (a, b) =>
        Number(decidesStatus.has(b.item.field)) - Number(decidesStatus.has(a.item.field)) ||
        b.vaccines.length - a.vaccines.length ||
        a.index - b.index,
    )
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
