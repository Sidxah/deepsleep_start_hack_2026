/**
 * engine.ts: the ONLY entry point the UI imports to get knowledge, verdicts and sentences.
 *
 * - The UI never imports src/engine/, src/mocks/ or src/server/ directly.
 * - Today the backend is the mock (src/mocks/): `getKnowledgeBase().knowledgeVersion` ends with
 *   "-mock" and the UI shows a MOCK badge. In B5 the real engine (src/engine/, pure TS in the browser)
 *   and the server functions replace `backend` below. The exported signatures do not change.
 * - There is never a silent fallback from a real verdict to a mock: one backend is active at a time.
 * - Every sentence is a `TemplateRef` rendered by `render(ref, lang)`. No model writes an answer.
 */
import {
  CANTON_CODES,
  type BookletReview,
  type CantonCode,
  type ClinicalValues,
  type ConsultationResult,
  type FollowUpQuestion,
  type IndicationType,
  type KnowledgeBase,
  type Lang,
  type ParsedQuestion,
  type PatientExplainer,
  type PatientInput,
  type Rule,
  type TemplateRef,
  type TriState,
  type VaccineId,
} from "@/lib/contracts";
import { ref } from "@/i18n/answers";
import { mockBackend } from "@/mocks";

export { render } from "@/i18n/answers";

/** What a backend must provide. The mock implements it today, the real engine in B5. */
export interface EngineBackend {
  knowledgeBase: KnowledgeBase;
  parseQuestion(text: string, lang: Lang): Promise<ParsedQuestion>;
  evaluateConsultation(input: PatientInput): ConsultationResult;
  getDemoBooklets(): BookletReview[];
  readBooklet(files: File[]): Promise<BookletReview>;
  evaluateBooklet(review: BookletReview, input: PatientInput): ConsultationResult;
}

/** The active backend. B5: replace `mockBackend` with the real one, nothing else changes. */
const backend: EngineBackend = mockBackend;

// ───────────────────────────── Knowledge ─────────────────────────────

/** The knowledge base in use (rules, cantonal rows, conflicts, sources, change log). */
export function getKnowledgeBase(): KnowledgeBase {
  return backend.knowledgeBase;
}

/** One sentence that describes a rule row in plain language ("How it works" page). */
export function describeRule(rule: Rule): TemplateRef {
  switch (rule.type) {
    case "booster_every_n_years": {
      const bands = rule.params.byAgeAtLastDose
        .map((band) =>
          band.toAgeExclusive === null
            ? `${band.fromAge}+:${band.years}`
            : `${band.fromAge}-${band.toAgeExclusive - 1}:${band.years}`,
        )
        .join("|");
      return ref("rule.booster_every_n_years", { bands, years: rule.params.intervalYears });
    }
    case "interval": {
      const { months, years } = rule.params.minInterval;
      const total = months ?? (years === undefined ? null : years * 12);
      return ref("rule.interval", { months: total });
    }
    case "insurance_coverage":
      return ref("rule.insurance_coverage", {
        setting: rule.params.setting,
        slCheck: rule.params.slCheckRequired,
      });
    case "coadministration":
      return ref("rule.coadministration", {
        sameDay: rule.params.sameDayAllowed,
        differentSites: rule.params.differentSites,
      });
    default:
      return ref("rule.generic", { id: rule.id, type: rule.type });
  }
}

/** Part A texts for the given vaccines, in the given order (vaccines without a text are skipped). */
export function getPatientExplainers(vaccines: VaccineId[]): PatientExplainer[] {
  const explainers = backend.knowledgeBase.patientExplainers;
  return vaccines.flatMap((vaccine) => explainers.filter((item) => item.vaccine === vaccine));
}

// ───────────────────────────── Patient input ─────────────────────────────

/** An empty input: "today" is the reference date of the knowledge base, everything else unknown. */
export function newPatientInput(): PatientInput {
  return {
    referenceDate: backend.knowledgeBase.defaultReferenceDate,
    ageYears: null,
    birthDate: null,
    pharmacyCanton: null,
    residenceCanton: null,
    situations: {},
    clinical: {},
    pregnancyWeek: null,
    expectedDueDate: null,
    indication: "routine",
    hasVaccinationRecord: "unknown",
    history: [],
    requestedVaccines: [],
    fromBookletId: null,
  };
}

const TRI_STATES: readonly TriState[] = ["yes", "no", "unknown"];
const INDICATIONS: readonly IndicationType[] = [
  "routine",
  "occupational",
  "travel",
  "post_exposure",
];
const CLINICAL_KEYS: readonly (keyof ClinicalValues)[] = [
  "nyhaClass",
  "goldStage",
  "gfrMlMin",
  "cd4PerMicroL",
  "bmi",
  "hba1cPercent",
  "prednisoloneMgPerDay",
];

function toNumber(value: string | number | null): number | null {
  if (value === null || value === "") return null;
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function toTriState(value: string | number | null): TriState | null {
  if (value === null) return "unknown";
  return TRI_STATES.find((item) => item === value) ?? null;
}

function toCanton(value: string | number | null): CantonCode | null | undefined {
  if (value === null || value === "") return null;
  return CANTON_CODES.find((code) => code === value);
}

function isStage(value: number): value is 1 | 2 | 3 | 4 {
  return value === 1 || value === 2 || value === 3 || value === 4;
}

/**
 * Returns a new input with the answer to one follow-up question written into the right field.
 * Pure: the given input is not modified. A value that does not fit the field leaves the input as is.
 */
export function applyAnswer(
  input: PatientInput,
  q: FollowUpQuestion,
  value: string | number | null,
): PatientInput {
  const field = q.field;
  switch (field) {
    case "ageYears": {
      const age = toNumber(value);
      return age !== null && age < 0 ? input : { ...input, ageYears: age };
    }
    case "birthDate":
      return { ...input, birthDate: typeof value === "string" && value !== "" ? value : null };
    case "pharmacyCanton":
    case "residenceCanton": {
      const canton = toCanton(value);
      return canton === undefined ? input : { ...input, [field]: canton };
    }
    case "indication": {
      const indication = INDICATIONS.find((item) => item === value);
      return indication ? { ...input, indication } : input;
    }
    case "hasVaccinationRecord": {
      const answer = toTriState(value);
      return answer ? { ...input, hasVaccinationRecord: answer } : input;
    }
    case "pregnancyWeek":
      return { ...input, pregnancyWeek: toNumber(value) };
    case "historyDate":
      // Dates of past doses are corrected on the booklet review screen, not through a follow-up.
      return input;
    default:
      break;
  }

  const clinicalKey = CLINICAL_KEYS.find((key) => key === field);
  if (clinicalKey) {
    const clinical: ClinicalValues = { ...input.clinical };
    const amount = toNumber(value);
    if (amount === null) {
      delete clinical[clinicalKey];
    } else if (clinicalKey === "nyhaClass" || clinicalKey === "goldStage") {
      if (!isStage(amount)) return input;
      clinical[clinicalKey] = amount;
    } else {
      clinical[clinicalKey] = amount;
    }
    return { ...input, clinical };
  }

  // Every remaining field is a situation flag (yes / no / unknown).
  const answer = toTriState(value);
  return answer ? { ...input, situations: { ...input.situations, [field]: answer } } : input;
}

// ───────────────────────────── Consultation ─────────────────────────────

/**
 * Free-text question -> structured fields shown as editable chips. The parser never answers:
 * the pharmacist confirms the fields, then `evaluateConsultation` computes the answer.
 */
export function parseQuestion(text: string, lang: Lang): Promise<ParsedQuestion> {
  return backend.parseQuestion(text, lang);
}

/** Computes every card for this person. Same input, same result. */
export function evaluateConsultation(input: PatientInput): ConsultationResult {
  return backend.evaluateConsultation(input);
}

/** Only the questions whose answer can change a card, sorted by priority. */
export function getFollowUpQuestions(input: PatientInput): FollowUpQuestion[] {
  return evaluateConsultation(input).followUps;
}

// ───────────────────────────── Booklet ─────────────────────────────

/** Ready-made booklet reviews for the demo (placeholder images, no personal data). */
export function getDemoBooklets(): BookletReview[] {
  return backend.getDemoBooklets();
}

/** Booklet photos -> transcription + interpretation, to be confirmed by the pharmacist. */
export function readBooklet(files: File[]): Promise<BookletReview> {
  return backend.readBooklet(files);
}

/** Status per vaccine from a reviewed booklet (the pharmacist's corrections win over the reading). */
export function evaluateBooklet(review: BookletReview, input: PatientInput): ConsultationResult {
  return backend.evaluateBooklet(review, input);
}
