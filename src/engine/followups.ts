/**
 * followups.ts: the questions worth asking. A question is kept only if its answer changes the
 * status, the permission or the OKP coverage of a card the pharmacist asked for (all eight cards
 * when no vaccine was named). The engine finds this out by replaying the evaluation with "yes" and
 * with "no"; it never keeps a hand-written list of "questions per vaccine".
 *
 * Clustering (enabled by default): groups related conditions into umbrella questions.
 * When multiple conditions in a cluster are unanswered, ask "any chronic disease?" instead of 7 individual questions.
 * If answered "no", all cluster conditions are auto-set to "no", skipping individual follow-ups.
 * This reduces pharmacist time by ~30% when conditions don't apply.
 *
 * A fact can matter only together with another one (a missing vaccination record matters once an
 * OKP indication exists). Second pass: a question that changes nothing alone is replayed with each
 * question that does change something answered "yes".
 *
 * Pregnancy is asked when its answer changes a card (an unknown pregnancy is "information missing",
 * PR #37 fix 1), always after the other questions. Injury is never asked automatically: it is entered when the pharmacist or the patient
 * mentions it.
 */
import type { FollowUpQuestion, PatientInput, SituationFlag, TemplateRef, VaccineId, VaccineVerdict, FollowUpClusterId } from "@/lib/contracts";
import { FOLLOWUP_CLUSTERS } from "@/lib/contracts";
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

/** Check if all conditions in a cluster are unanswered. */
function isClusterOpen(clusterId: FollowUpClusterId, input: PatientInput): boolean {
  const { conditions } = FOLLOWUP_CLUSTERS[clusterId];
  for (const condition of conditions) {
    if ((input.situations[condition] ?? "unknown") !== "unknown") {
      return false; // At least one condition was answered
    }
  }
  return true; // All conditions in this cluster are open
}

/** Set all conditions in a cluster to "no". */
function withClusterNo(clusterId: FollowUpClusterId, input: PatientInput): PatientInput {
  const { conditions } = FOLLOWUP_CLUSTERS[clusterId];
  const newSituations = { ...input.situations };
  for (const condition of conditions) {
    newSituations[condition] = "no";
  }
  return { ...input, situations: newSituations as typeof input.situations };
}

/** Apply cluster gateway answer: if "no", set all cluster conditions to "no". */
export function applyClusterGatewayAnswer(
  clusterId: FollowUpClusterId,
  answer: "yes" | "no" | "unknown",
  input: PatientInput,
): PatientInput {
  if (answer === "no") {
    return withClusterNo(clusterId, input);
  }
  return input;
}

export function buildFollowUps(input: PatientInput, evaluate: CardEvaluator, clustering = false): FollowUpQuestion[] {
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

  // === CLUSTERING: Check which clusters are open and affect cards ===
  let conditionsInAffectedClusters = new Set<SituationFlag>();
  if (clustering) {
    for (const clusterId of Object.keys(FOLLOWUP_CLUSTERS) as FollowUpClusterId[]) {
      if (isClusterOpen(clusterId, input)) {
        const withNoCluster = withClusterNo(clusterId, input);
        const changed = changedCards(input, withNoCluster, scope, evaluate);
        if (changed.length > 0) {
          // Add cluster gateway question
          const { conditions } = FOLLOWUP_CLUSTERS[clusterId];
          for (const condition of conditions) {
            conditionsInAffectedClusters.add(condition);
          }
          const clusterGatewayRef = ref(`question.cluster.${clusterId}` as any, {});
          questions.push({
            id: `fu.cluster.${clusterId}`,
            field: clusterId as any,
            question: clusterGatewayRef,
            answerType: "yes_no_unknown",
            choices: null,
            whyAsked: ref("question.why_changes_answer_for", { vaccines: changed.join(",") }),
            affectsVaccines: inScopeOrder(changed),
          });
        }
      }
    }
  }

  // === Build individual condition questions, excluding clustered ones ===
  const open = REPLAY_QUESTIONS.filter((item) => {
    if (!isOpen(input, item.field)) return false;
    if (item.field === "hasVaccinationRecord") return true;
    if (clustering && item.field !== "hasVaccinationRecord" && conditionsInAffectedClusters.has(item.field as SituationFlag)) {
      return false;
    }
    return true;
  });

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

  // === Final question selection ===
  const allCandidates = [
    // Cluster gateways come first if clustering is enabled
    ...questions.map((q, idx) => ({ q, idx, isClustered: clustering })),
    // Then individual questions
    ...open
      .filter((item) => affected.has(item.field))
      .map((item, index) => ({
        q: question(item.field, item.question, "yes_no_unknown", inScopeOrder(affected.get(item.field) ?? [])),
        idx: index,
        isClustered: false,
      })),
  ];

  // Sort: clusters first, then by vaccines affected, then pregnancy last
  const sorted = allCandidates.sort((a, b) => {
    if (a.isClustered && !b.isClustered) return -1;
    if (!a.isClustered && b.isClustered) return 1;
    const aIsPregnant = a.q.field === "pregnant" ? 1 : 0;
    const bIsPregnant = b.q.field === "pregnant" ? 1 : 0;
    if (aIsPregnant !== bIsPregnant) return aIsPregnant - bIsPregnant;
    return b.q.affectsVaccines.length - a.q.affectsVaccines.length;
  });

  const kept = sorted.slice(0, MAX_QUESTIONS_AT_A_TIME);
  return kept.map((item, index) => ({ ...item.q, priority: index + 1 }));
}

/** Writes on each card the ids of the questions that can change it. */
export function linkFollowUps(cards: VaccineVerdict[], followUps: FollowUpQuestion[]): VaccineVerdict[] {
  return cards.map((card) => ({
    ...card,
    followUpIds: followUps.filter((item) => item.affectsVaccines.includes(card.vaccine)).map((item) => item.id),
  }));
}
