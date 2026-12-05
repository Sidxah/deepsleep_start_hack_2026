/**
 * booklet.ts: a reviewed booklet becomes the vaccination history of the input.
 * Precedence: the pharmacist's correction wins over the reading. Entries marked unreadable are left
 * out. Nothing is interpreted here: antigens and dates come from the review as confirmed on screen.
 */
import type {
  BookletReview,
  BookletSectionType,
  ConsultationResult,
  DatePrecision,
  HistoryEntry,
  PartialIsoDate,
  PatientInput,
  VaccineId,
  VaccineVerdict,
} from "@/lib/contracts";
import { ref } from "@/i18n/answers";

function precisionOf(date: PartialIsoDate | null): DatePrecision {
  if (date === null) return "unknown";
  if (/^\d{4}-\d{2}-\d{2}$/.test(date)) return "day";
  if (/^\d{4}-\d{2}$/.test(date)) return "month";
  return /^\d{4}$/.test(date) ? "year" : "unknown";
}

export function historyFromReview(review: BookletReview): HistoryEntry[] {
  return review.entries
    .filter((item) => item.confirmation !== "unreadable")
    .map((item) => {
      const corrected = item.correction;
      const date = corrected ? corrected.dateIso : item.dateIso;
      return {
        id: item.line.id,
        antigens: corrected ? corrected.antigens : item.antigens,
        vaccine: corrected ? corrected.vaccine : item.vaccine,
        productClass: item.productClass,
        date,
        datePrecision: precisionOf(date),
        dateAlternatives: date === null ? item.dateAlternatives : [],
        doseNumber: item.doseNumber,
        source: "booklet",
        bookletLineId: item.line.id,
        confirmedByPharmacist: corrected !== null || item.confirmation === "confirmed",
        documented: item.documented,
      };
    });
}

/**
 * The input of a booklet consultation: birth date and canton from the booklet unless already entered.
 * The canton is inferred from the patient's postcode, so it is the residence canton too (TBE risk area).
 */
export function inputFromBooklet(review: BookletReview, input: PatientInput): PatientInput {
  return {
    ...input,
    birthDate: input.birthDate ?? review.birthDate,
    pharmacyCanton: input.pharmacyCanton ?? review.reading.cantonInferred,
    residenceCanton: input.residenceCanton ?? review.reading.cantonInferred,
    hasVaccinationRecord: "yes",
    history: historyFromReview(review),
    fromBookletId: review.reading.bookletId,
  };
}

/** Booklet sections that hold the doses of one of the eight vaccines. */
const SECTION_VACCINE: Partial<Record<BookletSectionType, VaccineId>> = {
  tbe: "tbe",
  influenza: "influenza",
  dtp_polio: "dtp_booster",
};

/**
 * A section that was not photographed is "not shown", not "empty": when no dose of its vaccine was
 * read anywhere else in the booklet, the card says "information missing" instead of computing a
 * schedule from zero doses. A card the rules leave without indication (not_indicated) stays as is.
 */
export function withUnphotographedSections(result: ConsultationResult, review: BookletReview): ConsultationResult {
  const missing = new Set(
    review.reading.sectionsNotPhotographed.flatMap((section) => {
      const vaccine = SECTION_VACCINE[section];
      return vaccine ? [vaccine] : [];
    }),
  );
  if (missing.size === 0) return result;
  const history = historyFromReview(review);
  const verdicts = result.verdicts.map((card): VaccineVerdict => {
    if (!missing.has(card.vaccine) || card.status === "not_indicated") return card;
    if (history.some((entry) => entry.vaccine === card.vaccine)) return card;
    const tbe = card.vaccine === "tbe";
    return {
      ...card,
      status: "information_missing",
      nextDoseDate: null,
      nextDoseDateAlternatives: [],
      reasons: [ref(tbe ? "reason.tbe_section_not_photographed" : "reason.booklet_section_not_photographed", {}), ...card.reasons],
      whereToCheck: ref(tbe ? "check.tbe_status_and_exposure" : "check.booklet_section_not_photographed", {}),
    };
  });
  return { ...result, verdicts };
}
