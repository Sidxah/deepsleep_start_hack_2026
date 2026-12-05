import { createFileRoute, Link } from "@tanstack/react-router";
import { useAppState } from "@/components/app/AppState";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { statusMeta, permissionMeta, coverageMeta } from "@/components/verdict/meta";
import { useT } from "@/i18n/ui";
import { formatDateCH } from "@/i18n/display";
import { render } from "@/lib/engine";
import type { VerdictStatus } from "@/lib/contracts";

const statusClasses: Record<VerdictStatus, string> = {
  due: "text-status-due border-status-due", up_to_date: "text-status-ok border-status-ok",
  booster_due: "text-status-booster border-status-booster", catch_up_needed: "text-status-catchup border-status-catchup",
  information_missing: "text-status-missing border-status-missing", not_indicated: "text-status-not-indicated border-status-not-indicated",
  not_yet_due: "text-status-not-yet border-status-not-yet",
};

export const Route = createFileRoute("/result")({
  head: () => ({ meta: [
    { title: "Ergebnis | Impf-Navigator" },
    { name: "description", content: "Ergebnis der Impfberatung – Demo des Impf-Navigators für Schweizer Apotheken." },
    { property: "og:title", content: "Ergebnis | Impf-Navigator" },
    { property: "og:description", content: "Ergebnis der Impfberatung – Demo des Impf-Navigators für Schweizer Apotheken." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: ResultPage,
});

/** Displays the stored facade result verbatim; no independent verdict computation. */
export function ResultPage() {
  const t = useT();
  const { result, lang } = useAppState();
  if (!result) return <section className="mx-auto w-full max-w-[1200px] px-4 py-6 lg:px-6"><h1 className="mb-4 text-[26px] font-semibold">{t("page.result")}</h1><p className="mb-4 text-muted-foreground">{t("result.empty")}</p><Button asChild><Link to="/consultation">{t("app.newConsultation")}</Link></Button></section>;
  return <section className="mx-auto w-full max-w-[1200px] px-4 py-6 lg:px-6">
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h1 className="text-[26px] font-semibold">{t("page.result")}</h1><Button asChild variant="outline"><Link to="/consultation">{t("result.changeFacts")}</Link></Button></div>
    <div className="mb-4 border-y py-3">
      <div className="flex flex-wrap items-center gap-3">{result.input.ageYears !== null && <span className="font-mono">{t("consult.ageShort", { age: result.input.ageYears })}</span>}{result.input.birthDate && <span className="font-mono">{formatDateCH(result.input.birthDate)}</span>}<span className="font-mono">{result.input.pharmacyCanton}</span>{result.knowledgeVersion.endsWith("-mock") && <Badge variant="outline">{t("result.mock")}</Badge>}</div>
      <p className="mt-2 text-sm text-muted-foreground">{t("result.calculatedOn", { date: formatDateCH(result.referenceDate) })} · {t("result.coverageDate", { date: formatDateCH(result.coverageEvaluationDate) })} · {t("result.version")} <span className="font-mono">{result.knowledgeVersion}</span></p>
    </div>
    {result.refusal ? <div role="alert" className="border-l-2 border-primary pl-3"><p>{render(result.refusal.message, lang)}</p>{result.refusal.whereToCheck && <p className="mt-2 text-muted-foreground">{render(result.refusal.whereToCheck, lang)}</p>}</div> : <>
      {result.generalWarnings.map((ref, i) => <p key={i} className="mb-3 border-l-2 border-primary pl-3 text-sm text-muted-foreground">{render(ref, lang)}</p>)}
      {result.coadministration && <p className="mb-4 border-y py-3">{render(result.coadministration.reason, lang)}</p>}
      <div className="grid grid-cols-1 items-start gap-4 min-[700px]:grid-cols-2">{result.verdicts.map((verdict) => {
        const status = statusMeta[verdict.status];
        const StatusIcon = status.icon;
        const PermissionIcon = permissionMeta[verdict.permission].icon;
        const CoverageIcon = coverageMeta[verdict.insuranceCoverage.status].icon;
        return <article key={verdict.vaccine} aria-labelledby={`verdict-${verdict.vaccine}`} className="min-w-0 rounded-md border p-4">
          <h2 id={`verdict-${verdict.vaccine}`} className="mb-3 text-base font-semibold">{t(`vaccine.${verdict.vaccine}`)}</h2>
          <Badge variant="outline" className={`max-w-full gap-2 whitespace-normal ${statusClasses[verdict.status]}`}><StatusIcon className="size-4 shrink-0" aria-hidden="true" />{t(status.key)}</Badge>
          <div className="mt-3 space-y-2">{verdict.reasons.map((ref, i) => <p key={i}>{render(ref, lang)}</p>)}<p className="flex items-start gap-2 text-sm"><PermissionIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />{t(permissionMeta[verdict.permission].key)}</p><p className="flex items-start gap-2 text-sm"><CoverageIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />{t(coverageMeta[verdict.insuranceCoverage.status].key)}</p><p className="text-sm text-muted-foreground">{render(verdict.insuranceCoverage.reason, lang)}</p>
            {verdict.nextDoseDate && <p className="text-sm">{t("result.nextDose")} : <span className="font-mono">{formatDateCH(verdict.nextDoseDate)}</span></p>}
            {verdict.doctorReasons.map(({ reason }, i) => <p key={i} className="text-sm">{render(reason, lang)}</p>)}
            {verdict.whereToCheck && <p className="text-sm text-muted-foreground">{render(verdict.whereToCheck, lang)}</p>}
            {verdict.conflicts.map((conflict) => <p key={conflict.conflict.id} className="border-l-2 border-primary pl-3 text-sm">{render(conflict.applied, lang)}</p>)}
          </div>
          {verdict.calculation.length > 0 && <details className="mt-3 border-t"><summary className="flex min-h-11 cursor-pointer items-center text-sm font-medium text-primary">{t("result.calculation")}</summary><ol className="list-decimal space-y-2 pl-6 text-sm">{verdict.calculation.map((step) => <li key={step.step}>{render(step.text, lang)}</li>)}</ol></details>}
          {verdict.citations.length > 0 && <details className="mt-3 border-t"><summary className="flex min-h-11 cursor-pointer items-center text-sm font-medium text-primary">{t("result.sources")} ({verdict.citations.length})</summary><ul className="divide-y">{verdict.citations.map((citation, i) => <li key={i} className="py-2 text-sm"><p className="font-medium">{citation.docId} · {citation.title}</p><p className="text-muted-foreground">{citation.version} · <span className="font-mono">{formatDateCH(citation.date)}</span>{citation.page !== null && ` · p. ${citation.page}`}</p><blockquote className="mt-2 break-words" lang={citation.quoteLang}>{citation.quote}</blockquote>{citation.quoteLang === "de" && <span className="text-xs text-muted-foreground">{t("source.originalDE")}</span>}</li>)}</ul></details>}
        </article>;
      })}</div>
    </>}
  </section>;
}
