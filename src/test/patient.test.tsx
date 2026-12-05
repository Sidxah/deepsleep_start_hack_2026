import { useEffect } from "react";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { createMemoryHistory, createRootRoute, createRoute, createRouter, Outlet, RouterProvider } from "@tanstack/react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AppStateProvider, useAppState } from "@/components/app/AppState";
import { LanguagePageTitle } from "@/components/app/LanguagePageTitle";
import { PatientWorkspace } from "@/components/patient/PatientWorkspace";
import { PublicVaccineInfo } from "@/components/patient/PublicVaccineInfo";
import { PatientExplainerSection } from "@/components/patient/PatientExplainerSection";
import { patientLanguage, patientQrUrl, patientReadAloudText } from "@/components/patient/presentation";
import { voicePlaceholder } from "@/components/patient/voice";
import { Toaster } from "@/components/ui/sonner";
import { ResultPage } from "@/routes/result";
import { translate } from "@/i18n/ui";
import { evaluateConsultation, getPatientExplainers, newPatientInput } from "@/lib/engine";
import type { HistoryEntry, MandatoryLang, VaccineId } from "@/lib/contracts";

const vaccines: VaccineId[] = ["influenza", "dtp_booster", "zoster"];
// One recorded zoster dose (fictional): since T14 the engine computes the dose-2 date shown on the sheet.
const zosterDose: HistoryEntry = { id: "H-ZOS-1", antigens: ["zoster"], vaccine: "zoster", productClass: "adjuvanted_subunit_zoster", date: "2026-10-15", datePrecision: "day", dateAlternatives: [], doseNumber: 1, source: "booklet", bookletLineId: null, confirmedByPharmacist: true, documented: true };
const input = () => ({ ...newPatientInput(), ageYears: 67, pharmacyCanton: "NE" as const, requestedVaccines: vaccines, hasVaccinationRecord: "yes" as const, history: [zosterDose] });

async function openPatient(selected: VaccineId[] = vaccines, read = vi.fn(), lang: MandatoryLang = "fr") {
  function Shell() {
    const state = useAppState();
    useEffect(() => {
      state.setLang(lang); state.setPharmacyCanton("NE"); state.setPatientInput(input());
      state.setResult(evaluateConsultation(input())); state.setSelectedVaccines(selected);
    }, []);
    return <><LanguagePageTitle /><output aria-label="app-language">{state.lang}</output><Outlet /><Toaster /></>;
  }
  const root = createRootRoute({ component: Shell });
  const explain = createRoute({ getParentRoute: () => root, path: "/explain", component: () => <PatientWorkspace onReadAloud={read} /> });
  const result = createRoute({ getParentRoute: () => root, path: "/result", component: ResultPage });
  const info = createRoute({ getParentRoute: () => root, path: "/info/$vaccineId", component: () => <PublicVaccineInfo id="zoster" lang="fr" onLanguageChange={() => {}} /> });
  const router = createRouter({ routeTree: root.addChildren([explain, result, info]), history: createMemoryHistory({ initialEntries: ["/explain"] }) });
  render(<AppStateProvider><RouterProvider router={router} /></AppStateProvider>);
  await screen.findByRole("link", { name: translate(lang, "patient.back") });
  return { router, read };
}

beforeEach(() => { localStorage.clear(); sessionStorage.clear(); });
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe("Patient presentation and privacy", () => {
  it("keeps NE age-67 selected vaccines and all reviewed texts unchanged in both languages", async () => {
    await openPatient();
    const explainers = getPatientExplainers(vaccines);
    expect(explainers.map((item) => item.vaccine)).toEqual(vaccines);
    for (const item of explainers) {
      const section = screen.getByRole("region", { name: translate("fr", `vaccine.${item.vaccine}`) });
      expect(within(section).getAllByText(item.protectsAgainst.fr, { exact: true }).length).toBeGreaterThan(0);
      expect(within(section).getAllByText(item.whyRecommended.fr, { exact: true }).length).toBeGreaterThan(0);
      if (item.nextStep) expect(within(section).getAllByText(item.nextStep.fr, { exact: true }).length).toBeGreaterThan(0);
    }
    fireEvent.click(screen.getByRole("button", { name: /^DE$/ }));
    for (const item of explainers) {
      const section = screen.getByRole("region", { name: translate("de", `vaccine.${item.vaccine}`) });
      expect(within(section).getAllByText(item.protectsAgainst.de, { exact: true }).length).toBeGreaterThan(0);
    }
    expect(screen.getByLabelText("app-language")).toHaveTextContent("fr");
    expect(localStorage.getItem("vn.lang")).toBe("fr");
    expect(sessionStorage.length).toBe(0);
    expect(Object.keys(localStorage).sort()).toEqual(["vn.lang", "vn.pharmacyCanton"]);
    await waitFor(() => expect(document.title).toBe(`${translate("de", "page.explain")} | Impf-Navigator`));
  });

  it("encodes exactly /info/zoster?lang=fr without patient facts or retained URL parameters", async () => {
    const { router } = await openPatient();
    const section = screen.getByRole("region", { name: translate("fr", "vaccine.zoster") });
    fireEvent.click(within(section).getByRole("button", { name: translate("fr", "patient.qr") }));
    const url = patientQrUrl(window.location.origin, "zoster", "fr");
    expect(new URL(url).pathname + new URL(url).search).toBe("/info/zoster?lang=fr");
    expect(patientQrUrl("https://example.org/private?age=67&name=secret#history", "zoster", "fr")).toBe("https://example.org/info/zoster?lang=fr");
    expect(new URL(screen.getByRole("link", { name: url }).getAttribute("href") ?? "", window.location.origin).href).toBe(url);
    expect(router.state.location.searchStr).toBe("");
    fireEvent.click(screen.getByRole("button", { name: translate("fr", "common.close") }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("sends every reviewed sentence without rewriting to the read-aloud prop", async () => {
    const { read } = await openPatient();
    const item = getPatientExplainers(["zoster"])[0];
    if (!item) throw new Error("Missing facade explainer");
    const section = screen.getByRole("region", { name: translate("fr", "vaccine.zoster") });
    fireEvent.click(within(section).getByRole("button", { name: translate("fr", "patient.readAloud") }));
    expect(read).toHaveBeenCalledWith([item.protectsAgainst.fr, item.whyRecommended.fr, item.nextStep?.fr, item.sideEffects?.fr].filter((value) => value !== undefined).join("\n\n"), "fr");
    expect(patientReadAloudText(item, "de")).toContain(item.protectsAgainst.de);
  });

  it("read-aloud placeholder only shows a toast, without calling the network", async () => {
    render(<Toaster />);
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    act(() => voicePlaceholder("reviewed text", "fr"));
    await screen.findByText(translate("fr", "patient.voicePending"));
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("uses only the facade next-dose date and calls native printing", async () => {
    await openPatient();
    const result = evaluateConsultation(input());
    const date = result.verdicts.find((verdict) => verdict.vaccine === "zoster")?.nextDoseDate;
    if (!date) throw new Error("Missing facade date");
    const section = screen.getByRole("region", { name: translate("fr", "vaccine.zoster") });
    expect(section.querySelector("time[datetime]")).toHaveAttribute("datetime", date);
    const print = vi.spyOn(window, "print").mockImplementation(() => {});
    fireEvent.click(screen.getByRole("button", { name: translate("fr", "patient.print") }));
    expect(print).toHaveBeenCalledOnce();
  });

  it("returns to the result when nothing is selected", async () => {
    const { router } = await openPatient([]);
    expect(screen.queryAllByRole("button", { name: translate("fr", "patient.qr") })).toHaveLength(0);
    fireEvent.click(screen.getByRole("link", { name: translate("fr", "patient.back") }));
    await waitFor(() => expect(router.state.location.pathname).toBe("/result"));
  });

  it("public explanations never show next-dose dates even with patient memory present", async () => {
    const { router } = await openPatient();
    await act(async () => { await router.navigate({ to: "/info/$vaccineId", params: { vaccineId: "zoster" }, search: { lang: "fr" } }); });
    expect(document.querySelector("time[datetime]")).toBeNull();
    expect(screen.queryByText("Neuchâtel")).not.toBeInTheDocument();
    const item = getPatientExplainers(["zoster"])[0];
    if (!item) throw new Error("Missing facade explainer");
    expect(screen.getAllByText(item.protectsAgainst.fr, { exact: true }).length).toBeGreaterThan(0);
  });

  it("invalid public vaccine and language use neutral defaults", () => {
    expect(patientLanguage("fr")).toBe("fr");
    expect(patientLanguage("de")).toBe("de");
    expect(patientLanguage("en")).toBe("de");
    expect(patientLanguage(undefined)).toBe("de");
    render(<AppStateProvider><PublicVaccineInfo id="not-a-vaccine" lang="de" onLanguageChange={() => {}} /></AppStateProvider>);
    expect(screen.queryByRole("region")).not.toBeInTheDocument();
  });

  it("opens the selected patient sheet from the pharmacist result and returns without changing its language", async () => {
    const { router } = await openPatient();
    fireEvent.click(screen.getByRole("link", { name: translate("fr", "patient.back") }));
    const explain = await screen.findByRole("button", { name: translate("fr", "result.explain") });
    expect(explain).toBeEnabled();
    fireEvent.click(explain);
    await screen.findByRole("region", { name: translate("fr", "vaccine.zoster") });
    expect(router.state.location.pathname).toBe("/explain");
    fireEvent.click(screen.getByRole("button", { name: /^DE$/ }));
    fireEvent.click(screen.getByRole("link", { name: translate("de", "patient.back") }));
    await screen.findByRole("heading", { level: 1, name: translate("fr", "page.result") });
    expect(router.state.location.pathname).toBe("/result");
    expect(router.state.location.searchStr).toBe("");
    expect(localStorage.getItem("vn.lang")).toBe("fr");
  });

  it("side effects with supplied text are passed through, while null uses the pharmacist fallback", () => {
    const original = getPatientExplainers(["zoster"])[0];
    if (!original) throw new Error("Missing facade explainer");
    const effects = { de: "reviewed DE side effects", fr: "reviewed FR side effects" };
    const { rerender } = render(<AppStateProvider><PatientExplainerSection explainer={{ ...original, sideEffects: effects }} lang="fr" onReadAloud={() => {}} /></AppStateProvider>);
    expect(screen.getByText(effects.fr, { exact: true })).toBeVisible();
    rerender(<AppStateProvider><PatientExplainerSection explainer={{ ...original, sideEffects: null }} lang="fr" onReadAloud={() => {}} /></AppStateProvider>);
    expect(screen.queryByText(effects.fr)).not.toBeInTheDocument();
    expect(screen.getByText(translate("fr", "patient.sideEffectsAsk"))).toBeVisible();
  });
});