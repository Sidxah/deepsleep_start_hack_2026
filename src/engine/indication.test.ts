/**
 * Unknown facts must give "information missing", never "not indicated" (PR #37, fix 1).
 * Rows are built inside the test (testRule): only the facts change, never a quote.
 */
import { describe, expect, it } from "vitest";

import type { ExposureRule, PregnancyWindowRule, RiskGroupRule } from "@/lib/contracts";
import { dose, input, kbWith, testRule, TODAY } from "./__fixtures__/test-kb";
import { buildContext } from "./evaluate";
import { evaluateStatus } from "./recommendation";

const tbeExposure = testRule<ExposureRule>({
  id: "TEST.TBE.EXPOSURE",
  type: "exposure",
  vaccine: "tbe",
  params: { exposure: "lives_or_stays_in_tbe_risk_area", excludedCantons: ["TI"], minAgeYears: null, lookbackYears: null },
});

const rsvPregnancy = testRule<PregnancyWindowRule>({
  id: "TEST.RSV.PREGNANCY",
  type: "pregnancy_window",
  vaccine: "rsv",
  params: { fromWeek: 24, idealUntilWeek: null, toWeek: 36, scope: "every_pregnancy", dueDateMonths: null },
});

const immunoRisk = testRule<RiskGroupRule>({
  id: "TEST.ZOSTER.IMMUNO",
  type: "risk_group",
  vaccine: "zoster",
  params: {
    tiers: [
      {
        minAgeYears: null,
        maxAgeYearsExclusive: null,
        anyOf: [{ fact: "immunodeficiency", op: "==", value: "yes" }],
        level: "risk_group",
        referToDoctor: false,
      },
    ],
  },
});

const kb = kbWith([tbeExposure, rsvPregnancy, immunoRisk]);

function statusOf(vaccine: "tbe" | "rsv" | "zoster", overrides: Parameters<typeof input>[0]) {
  const context = buildContext(input(overrides), kb, TODAY);
  return evaluateStatus(vaccine, context).status;
}

describe("indication: unknown facts are information missing", () => {
  it("TBE, age 40, residence unknown, no exposure answer: information missing, not not_indicated", () => {
    expect(statusOf("tbe", { ageYears: 40 })).toBe("information_missing");
  });

  it("TBE, residence TI (excluded), exposure unknown: information missing", () => {
    expect(statusOf("tbe", { ageYears: 40, residenceCanton: "TI" })).toBe("information_missing");
  });

  it("RSV, age 30, pregnancy unknown: information missing", () => {
    expect(statusOf("rsv", { ageYears: 30 })).toBe("information_missing");
  });

  it("risk_group at unknown (immunodeficiency not entered): information missing", () => {
    expect(statusOf("zoster", { ageYears: 40 })).toBe("information_missing");
  });

  it("PR #37 fix 2: an indicated vaccine with no schedule row never shows up_to_date from one entry", () => {
    // immunoRisk indicates zoster for this patient, and no schedule row exists in kb: no answer without a rule.
    const oneEntry = input({
      ageYears: 70,
      situations: { immunodeficiency: "yes" },
      hasVaccinationRecord: "yes",
      history: [dose("zoster", "2025-03-01", { antigens: ["zoster"] })],
    });
    expect(evaluateStatus("zoster", buildContext(oneEntry, kb, TODAY)).status).toBe("information_missing");
  });

  it("every indication rule answered 0: not_indicated stays", () => {
    expect(statusOf("tbe", { ageYears: 40, residenceCanton: "TI", situations: { lives_or_stays_in_tbe_risk_area: "no" } })).toBe(
      "not_indicated",
    );
    expect(statusOf("zoster", { ageYears: 40, situations: { immunodeficiency: "no" } })).toBe("not_indicated");
  });
});
