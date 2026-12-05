/**
 * MOCK question parser (annex B.4): keyword matching only, no model, no network.
 * It only fills structured fields; the answer always comes from the consultation result.
 * The real local parser (B4) and the Nebius fallback replace it behind the same facade.
 */
import {
  CANTON_CODES,
  type CantonCode,
  type Lang,
  type LlmCallMeta,
  type ParsedQuestion,
  type QuestionType,
  type QuestionTypeName,
  type Refusal,
  type SituationFlag,
  type TriState,
  type VaccineId,
} from "@/lib/contracts";
import { ref } from "@/i18n/answers";
import { mockSource } from "./citations";

const NO_MODEL: LlmCallMeta = {
  provider: "none",
  model: null,
  latencyMs: null,
  retries: 0,
  fallbackUsed: false,
  error: null,
};

/** Lower case, accents removed: "Zürich" -> "zurich", "Neuchâtel" -> "neuchatel". */
function simplify(text: string): string {
  return text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

const VACCINE_WORDS: [VaccineId, RegExp][] = [
  ["influenza", /grippe|influenza|\bflu\b/],
  ["covid19", /covid|corona/],
  ["tbe", /fsme|zecken|tique|encephalite|\btbe\b/],
  ["zoster", /gurtelrose|zoster|zona\b|shingles/],
  ["dtp_booster", /starrkrampf|tetanus|tetanos|diphther|diphter|keuchhusten|coqueluche|pertussis/],
  ["pneumococcal", /pneumokokk|pneumocoq|pneumococc/],
  ["meningococcal", /meningokokk|meningocoq|meningococc/],
  ["rsv", /\brsv\b|\bvrs\b/],
];

const TYPE_NAMES: Record<QuestionType, QuestionTypeName> = {
  1: "is_due",
  2: "which_vaccines",
  3: "pharmacy_allowed_in_canton",
  4: "doctor_or_medical_order_needed",
  5: "next_dose_date",
  6: "okp_covered",
  7: "why",
  8: "booklet_status",
  9: "explain_to_patient",
  10: "coadministration",
};

/**
 * Listed in the order the answer screen shows them (annex B.4: 10, 6, 3).
 * Tested on the lower-cased text WITH accents ("dû" must not match the article "du").
 */
const TYPE_WORDS: [QuestionType, RegExp][] = [
  [10, /zusammen|gleichzeitig|ensemble|même jour|en même temps|together|same day/],
  [6, /bezahlt|übernommen|krankenkasse|\bokp\b|rembours|pris en charge|prise en charge|covered/],
  [3, /kanton|canton|darf ich|darf die apotheke|puis-je|peut-elle|may i|am i allowed/],
  [1, /fällig|dû|\bdue\b/],
  [5, /\bwann\b|\bquand\b|\bwhen\b/],
];

const CANTON_NAMES: [CantonCode, RegExp][] = [
  ["ZH", /\bzurich\b/],
  ["BE", /\bbern\b|\bberne\b/],
  ["LU", /\bluzern\b|\blucerne\b/],
  ["FR", /\bfreiburg\b|\bfribourg\b/],
  ["SO", /\bsolothurn\b|\bsoleure\b/],
  ["BS", /\bbasel-stadt\b|\bbale-ville\b/],
  ["BL", /\bbasel-landschaft\b|\bbaselland\b|\bbale-campagne\b/],
  ["SH", /\bschaffhausen\b|\bschaffhouse\b/],
  ["SG", /\bst\.? ?gallen\b|\bsaint-gall\b/],
  ["GR", /\bgraubunden\b|\bgrisons\b/],
  ["AG", /\baargau\b|\bargovie\b/],
  ["TG", /\bthurgau\b|\bthurgovie\b/],
  ["TI", /\btessin\b|\bticino\b/],
  ["VD", /\bwaadt\b|\bvaud\b/],
  ["VS", /\bwallis\b|\bvalais\b/],
  ["NE", /\bneuenburg\b|\bneuchatel\b/],
  ["GE", /\bgenf\b|\bgeneve\b/],
  ["JU", /\bjura\b/],
  ["SZ", /\bschwyz\b/],
  ["GL", /\bglarus\b|\bglaris\b/],
  ["ZG", /\bkanton zug\b|\bzoug\b/],
  ["OW", /\bobwalden\b|\bobwald\b/],
  ["NW", /\bnidwalden\b|\bnidwald\b/],
  ["UR", /\bkanton uri\b|\bcanton d'uri\b/],
  ["AR", /\bausserrhoden\b|\brhodes-exterieures\b/],
  ["AI", /\binnerrhoden\b|\brhodes-interieures\b/],
];

/** Vaccines outside the eight of the case: the tool says "I don't know" and where to check. */
const OUT_OF_SCOPE = /gelbfieber|fievre jaune|yellow fever|tollwut|\brage\b|rabies|typhus|typhoide/;

function findCanton(original: string, simple: string): CantonCode | null {
  // A canton code written in capitals ("Kanton ZH", "canton NE").
  for (const token of original.match(/\b[A-Z]{2}\b/g) ?? []) {
    const code = CANTON_CODES.find((item) => item === token);
    if (code) return code;
  }
  for (const [code, pattern] of CANTON_NAMES) {
    if (pattern.test(simple)) return code;
  }
  return null;
}

function findRefusal(simple: string): { refusal: Refusal; outOfScopeRaw: string | null } | null {
  if (/\bmarken?\b|\bmarques?\b|\bbrands?\b/.test(simple)) {
    const productInformation = mockSource("L02").url;
    return {
      refusal: {
        reason: "brand_choice",
        message: ref("refusal.brand_choice", {}),
        whereToCheck: productInformation
          ? ref("check.product_information", { url: productInformation })
          : null,
      },
      outOfScopeRaw: null,
    };
  }
  if (/diagnos/.test(simple)) {
    return {
      refusal: { reason: "diagnosis", message: ref("refusal.diagnosis", {}), whereToCheck: null },
      outOfScopeRaw: null,
    };
  }
  const outOfScope = OUT_OF_SCOPE.exec(simple);
  if (outOfScope) {
    const raw = outOfScope[0];
    return {
      refusal: {
        reason: "out_of_scope_vaccine",
        message: ref("refusal.out_of_scope_vaccine", { raw }),
        whereToCheck: ref("check.travel_medicine", {}),
      },
      outOfScopeRaw: raw,
    };
  }
  return null;
}

/** Mock of `parseQuestion` (local parser only). */
export function mockParseQuestion(text: string, lang: Lang): Promise<ParsedQuestion> {
  const simple = simplify(text);

  const vaccines = VACCINE_WORDS.filter(([, pattern]) => pattern.test(simple)).map(([id]) => id);
  const ageMatch = /\b(\d{1,3})\s*-?\s*(?:jahre|jahrig|ans\b|an\b|years|year-old|yo\b)/.exec(
    simple,
  );
  const ageYears = ageMatch?.[1] ? Number(ageMatch[1]) : null;
  const canton = findCanton(text, simple);

  const situations: Partial<Record<SituationFlag, TriState>> = {};
  if (/schwanger|enceinte|pregnan/.test(simple)) situations.pregnant = "yes";
  if (/immunschw|immunsuppr|immunodefici|immunodepr/.test(simple)) {
    situations.immunodeficiency = "yes";
  }

  const lower = text.toLowerCase();
  const matchedTypes = TYPE_WORDS.filter(([, pattern]) => pattern.test(lower)).map(
    ([type]) => type,
  );
  const typeNumbers: QuestionType[] =
    matchedTypes.length > 0 ? matchedTypes : vaccines.length > 0 ? [1] : [2];

  const refused = findRefusal(simple);
  const understood = [ageYears !== null, canton !== null, vaccines.length > 0].filter(
    Boolean,
  ).length;

  return Promise.resolve({
    status: "ok",
    types: typeNumbers.map((type) => ({ type, name: TYPE_NAMES[type] })),
    vaccines,
    outOfScopeVaccineRaw: refused?.outOfScopeRaw ?? null,
    ageYears,
    canton,
    situations,
    indication: null,
    questionLang: lang,
    refusal: refused?.refusal ?? null,
    confidence: understood === 3 ? "high" : understood === 0 ? "low" : "medium",
    unparsed: [],
    parser: "local",
    model: NO_MODEL,
  });
}
