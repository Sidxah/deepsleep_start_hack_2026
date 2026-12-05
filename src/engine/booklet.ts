/**
 * booklet.ts: a reviewed booklet becomes the vaccination history of the input.
 * Precedence: the pharmacist's correction wins over the reading. Entries marked unreadable are left
 * out. Nothing is interpreted here: antigens and dates come from the review as confirmed on screen.
 */
import type { BookletReview, DatePrecision, HistoryEntry, PartialIsoDate, PatientInput } from "@/lib/contracts";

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
