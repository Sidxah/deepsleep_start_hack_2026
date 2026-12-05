/**
 * The facade as the UI uses it since B3: the real engine answers influenza and the dT booster,
 * the six other cards are still the mock ones (MOCK badge). Patients are fictional.
 */
import { describe, expect, it } from "vitest";

import { narrowKb, officialKb, ruleById } from "@/engine/__fixtures__/test-kb";
import { knowledgeBaseSchema } from "@/knowledge/schema";
import type { PatientInput, VaccineId } from "@/lib/contracts";
import { mockBackend } from "@/mocks";
import {
  createRealBackend,
  evaluateBooklet,
  evaluateConsultation,
  getDemoBooklets,
  getFollowUpQuestions,
  getKnowledgeBase,
  getPatientExplainers,
  isKnowledgeLoaded,
  lastEvaluationMs,
  mergeKnowledge,
  newPatientInput,
  REAL_VACCINES,
  render,
} from "./engine";

const patient = (overrides: Partial<PatientInput>): PatientInput => ({ ...newPatientInput(), ...overrides });
const card = (input: PatientInput, vaccine: VaccineId) => {
  const found = evaluateConsultation(input).verdicts.find((item) => item.vaccine === vaccine);
  if (!found) throw new Error(`no card for ${vaccine}`);
  return found;
};

describe("facade: knowledge", () => {
  it("is loaded by the test setup and keeps the MOCK badge while six vaccines are mocked", () => {
    expect(isKnowledgeLoaded()).toBe(true);
    const knowledge = getKnowledgeBase();
    expect(knowledge.knowledgeVersion).toBe(`${officialKb.knowledgeVersion}+${narrowKb.knowledgeVersion}+partial-mock`);
    expect(knowledge.knowledgeVersion).toMatch(/-mock$/);
    expect(Object.keys(knowledge.cantonPermissions)).toHaveLength(208);
    expect(knowledge.conflicts).toHaveLength(108);
    expect(knowledge.sources).toHaveLength(30);
    const parsed = knowledgeBaseSchema.safeParse(knowledge);
    expect(parsed.success ? [] : parsed.error.issues).toEqual([]);
  });

  it("starts from the same reference date before and after loading", () => {
    expect(officialKb.defaultReferenceDate).toBe(mockBackend.knowledgeBase.defaultReferenceDate);
    expect(newPatientInput().referenceDate).toBe(officialKb.defaultReferenceDate);
  });

  it("drops the narrow rule rows as soon as the official knowledge base has rules", () => {
    const firstRule = narrowKb.rules[0];
    if (!firstRule) throw new Error("fixture without rules");
    expect(mergeKnowledge(officialKb, narrowKb).rules).toHaveLength(narrowKb.rules.length);
    const withRules = mergeKnowledge({ ...officialKb, rules: [firstRule] }, narrowKb);
    expect(withRules.rules).toEqual([firstRule]);
    expect(withRules.knowledgeVersion).toBe(officialKb.knowledgeVersion);
  });

  it("still serves the patient explainers", () => {
    expect(getPatientExplainers(["zoster", "rsv", "influenza"]).map((item) => item.vaccine)).toEqual(["zoster", "influenza"]);
  });
});

describe("facade: hybrid consultation", () => {
  it("answers influenza and the dT booster with the engine, the other cards with the mock, in the same order", () => {
    const input = patient({ ageYears: 67, pharmacyCanton: "NE" });
    const result = evaluateConsultation(input);
    const mock = mockBackend.evaluateConsultation(input);
    expect(result.verdicts.map((item) => item.vaccine)).toEqual(mock.verdicts.map((item) => item.vaccine));
    expect(result.knowledgeVersion).toMatch(/-mock$/);
    for (const verdict of result.verdicts) {
      const fromMock = mock.verdicts.find((item) => item.vaccine === verdict.vaccine);
      if (REAL_VACCINES.includes(verdict.vaccine)) {
        // Engine cards cite real table rows (sheet + row); a 67-year-old without history is never "booster due".
        expect(verdict.citations.some((item) => item.docId === "T01" && item.provenance?.sheet === "Rules")).toBe(true);
      } else {
        expect({ ...verdict, followUpIds: [] }).toEqual({ ...fromMock, followUpIds: [] });
      }
    }
    expect(result.verdicts.find((item) => item.vaccine === "dtp_booster")?.status).toBe("information_missing");
    expect(result.verdicts.find((item) => item.vaccine === "influenza")?.ruleIdsFired).toContain("FLU.REC.AGE65");
    expect(result.verdicts.find((item) => item.vaccine === "pneumococcal")?.permission).toBe("doctor_needed");
    expect(result.generalWarnings).toEqual([{ key: "warning.okp_pharmacy_rules_from", params: { date: "2027-01-01" } }]);
    expect(result.coverageEvaluationDate).toBe("2027-01-01");
  });

  it("is deterministic; the measured time is kept outside the result", () => {
    const input = patient({ ageYears: 67, pharmacyCanton: "NE" });
    expect(evaluateConsultation(input)).toEqual(evaluateConsultation(input));
    expect(lastEvaluationMs()).not.toBeNull();
    expect(lastEvaluationMs() ?? Infinity).toBeLessThan(50);
  });

  it("first sample question (55 years, ZH, influenza + zoster): three questions, citing requested vaccines only", () => {
    const input = patient({ ageYears: 55, pharmacyCanton: "ZH", requestedVaccines: ["influenza", "zoster"] });
    const questions = getFollowUpQuestions(input);
    expect(questions.map((item) => item.field)).toEqual(["immunodeficiency", "pregnant", "chronic_lung_disease"]);
    expect(questions.map((item) => item.affectsVaccines)).toEqual([["influenza", "zoster"], ["influenza"], ["influenza"]]);
    for (const question of questions) {
      for (const lang of ["de", "fr"] as const) {
        const why = render(question.whyAsked, lang);
        expect(why).not.toMatch(/Pneumo|pneumo|Covid|COVID|RSV|VRS|FSME|Tetanus|tétanos/);
      }
    }
    // Unanswered risk facts are unknown, not "no" (PR #37 fix 1): the healthy answers come first.
    expect(card(input, "influenza").status).toBe("information_missing");
    const healthy = Object.fromEntries(
      ruleById("FLU.REC.RISK_COMPLICATIONS", "risk_group").params.tiers.flatMap((tier) =>
        tier.anyOf === "all" ? [] : tier.anyOf.map((item) => [item.fact, "no"]),
      ),
    );
    const influenza = card({ ...input, situations: healthy }, "influenza");
    expect(influenza.status).toBe("not_indicated");
    expect(influenza.insuranceCoverage.status).toBe("not_covered");
    expect(influenza.permission).toBe("pharmacy_may_vaccinate");
    expect(card({ ...input, situations: { immunodeficiency: "yes" } }, "influenza")).toMatchObject({ status: "due", permission: "doctor_needed" });
  });

  it("starts the co-administration sentence with a capital letter in German and French", () => {
    for (const requested of [["zoster", "pneumococcal"], ["influenza", "dtp_booster"], ["influenza", "zoster"]] as VaccineId[][]) {
      const answer = evaluateConsultation(patient({ ageYears: 67, pharmacyCanton: "NE", requestedVaccines: requested })).coadministration;
      if (!answer) throw new Error("no co-administration answer");
      for (const lang of ["de", "fr"] as const) {
        const text = render(answer.reason, lang);
        expect(text.charAt(0), text).toBe(text.charAt(0).toLocaleUpperCase("de-CH"));
        expect(text.charAt(0), text).toMatch(/\p{Lu}/u);
      }
    }
    expect(render({ key: "coadmin.same_day_different_sites", params: { vaccines: "zoster,pneumococcal" } }, "fr")).toMatch(/^Zona et pneumocoques : /);
  });
});

describe("facade: booklet", () => {
  it("French demo booklet: dT booster due since 07.09.2024 in five steps, same dates in German and French", () => {
    const review = getDemoBooklets().find((item) => item.reading.bookletId === "B2");
    if (!review) throw new Error("demo booklet B2 missing");
    const result = evaluateBooklet(review, newPatientInput());
    const booster = result.verdicts.find((item) => item.vaccine === "dtp_booster");
    expect(booster?.status).toBe("booster_due");
    expect(booster?.calculation).toHaveLength(5);
    expect(booster?.calculation.find((item) => item.isResult)?.outputDate).toBe("2024-09-07");
    const dates = (lang: "de" | "fr") => (booster?.calculation ?? []).flatMap((item) => render(item.text, lang).match(/\d{2}\.\d{2}\.\d{4}/g) ?? []);
    expect(dates("fr")).toEqual(dates("de"));
    expect(dates("de")).toContain("07.09.2024");
    expect(result.verdicts.find((item) => item.vaccine === "influenza")?.status).toBe("due");
    // Mock cards of the same booklet are unchanged (second zoster dose on 15.12.2026, pneumococcal: doctor in NE).
    expect(result.verdicts.find((item) => item.vaccine === "zoster")?.nextDoseDate).toBe("2026-12-15");
    expect(result.verdicts.find((item) => item.vaccine === "pneumococcal")?.permission).toBe("doctor_needed");
  });
});

describe("realBackend (all eight vaccines on the engine, active from B5)", () => {
  it("answers 'information missing' for vaccines without rule rows instead of a mock card", () => {
    const backend = createRealBackend(mergeKnowledge(officialKb, narrowKb));
    const result = backend.evaluateConsultation(patient({ ageYears: 67, pharmacyCanton: "NE" }));
    expect(result.knowledgeVersion).not.toMatch(/mock/);
    expect(result.verdicts).toHaveLength(8);
    expect(result.verdicts.filter((item) => item.status === "information_missing").map((item) => item.vaccine)).toEqual(
      expect.arrayContaining(["covid19", "zoster", "pneumococcal", "tbe", "rsv", "meningococcal"]),
    );
  });
});
