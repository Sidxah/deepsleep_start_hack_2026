import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAppState } from "@/components/app/AppState";
import { formatDateCH } from "@/i18n/display";
import { translate, useT } from "@/i18n/ui";
import { getPatientExplainers } from "@/lib/engine";
import type { MandatoryLang } from "@/lib/contracts";
import { PatientLanguageSwitch } from "./PatientLanguageSwitch";
import { PatientExplainerSection, type ReadAloud } from "./PatientExplainerSection";
import { voicePlaceholder } from "./voice";

export function PatientWorkspace({ onReadAloud = voicePlaceholder }: { onReadAloud?: ReadAloud }) {
  const state = useAppState();
  // Local choice is never written to AppState, storage or the consultation URL.
  const [choice, setChoice] = useState<MandatoryLang | null>(null);
  const lang = choice ?? state.lang;
  const t = useT(lang);
  const explainers = getPatientExplainers(state.selectedVaccines);
  useEffect(() => {
    const title = `${translate(lang, "page.explain")} | ${translate(lang, "app.name")}`;
    const sync = () => { if (document.title !== title) document.title = title; };
    const observer = new MutationObserver(sync);
    observer.observe(document.head, { childList: true, subtree: true, characterData: true });
    sync();
    document.documentElement.lang = lang;
    return () => { observer.disconnect(); document.documentElement.lang = state.lang; };
  }, [lang, state.lang]);
  return <div className="patient-page" lang={lang}>
    <div className="patient-toolbar patient-no-print">
      <Button asChild variant="outline" className="patient-back"><Link to="/result"><ArrowLeft aria-hidden="true" />{t("patient.back")}</Link></Button>
      <PatientLanguageSwitch lang={lang} onChange={setChoice} />
      {explainers.length > 0 && <Button variant="outline" onClick={() => window.print()}><Printer aria-hidden="true" />{t("patient.print")}</Button>}
    </div>
    <h1 className="sr-only">{t("page.explain")}</h1>
    {explainers.length === 0 ? <p className="patient-empty">{t(state.selectedVaccines.length === 0 ? "patient.empty" : "patient.unavailable")}</p> : <>
      <div className="patient-print-heading">
        {state.pharmacyCanton && <p>{t(`canton.${state.pharmacyCanton}`)}</p>}
        {state.result && <p>{t("patient.evaluatedOn", { date: formatDateCH(state.result.referenceDate) })}</p>}
      </div>
      {explainers.map((explainer) => <PatientExplainerSection key={explainer.vaccine} explainer={explainer} lang={lang} nextDoseDate={state.result?.verdicts.find((verdict) => verdict.vaccine === explainer.vaccine)?.nextDoseDate ?? null} onReadAloud={onReadAloud} />)}
    </>}
  </div>;
}