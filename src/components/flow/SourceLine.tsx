import { useState } from "react";
import { formatDateCH } from "@/i18n/display";
import { useT } from "@/i18n/ui";
import type { Citation } from "@/lib/contracts";
import { textBtn } from "./classes";

type T = ReturnType<typeof useT>;

/** "Title · Page 7 · Fussnote 13" or "Title · Rules · Row 103": where the passage is, as stored in the citation. */
export function citationRef(citation: Citation, t: T): string {
  return [
    citation.title,
    citation.page !== null ? t("citation.page", { page: citation.page }) : null,
    citation.section,
    citation.provenance?.sheet,
    citation.provenance?.row != null ? t("citation.row", { row: citation.provenance.row }) : null,
  ].filter(Boolean).join(" · ");
}

/** The passage, then document, version and date: always visible, never behind a click. */
export function SourceLine({ citation }: { citation: Citation }) {
  const t = useT();
  const missing = <span className="text-muted-foreground">{t("v3.notStated")}</span>;
  return (
    <div data-source={citation.docId} className="mb-3 border-l-2 border-border py-px pl-[14px]">
      <p lang={citation.quoteLang} className="text-[15px] leading-normal">“{citation.quote}”</p>
      <div className="mt-[6px] flex flex-wrap gap-x-[22px] gap-y-[2px] text-[13px] text-foreground">
        <span><span className="text-faint">{t("v3.document")}</span>&nbsp; {citationRef(citation, t)}</span>
        <span><span className="text-faint">{t("citation.version")}</span>&nbsp; {citation.version || missing}</span>
        <span><span className="text-faint">{t("citation.date")}</span>&nbsp; {citation.date ? formatDateCH(citation.date) : missing}</span>
      </div>
    </div>
  );
}

function sameSource(a: Citation, b: Citation): boolean {
  return a.docId === b.docId && a.page === b.page && a.section === b.section && a.quote === b.quote
    && a.provenance?.row === b.provenance?.row;
}

/** First source shown; the others open in place. A passage listed twice is shown once. */
export function SourceList({ citations }: { citations: Citation[] }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const unique = citations.filter((c, i) => citations.findIndex((other) => sameSource(other, c)) === i);
  if (unique.length === 0) return <p className="text-[15px] text-muted-foreground">{t("citation.unavailable")}</p>;
  const shown = open ? unique : unique.slice(0, 1);
  return (
    <div>
      {shown.map((citation, i) => <SourceLine key={i} citation={citation} />)}
      {unique.length > 1 && (
        <button type="button" className={textBtn} aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? t("v3.showLess") : t("v3.showSources", { n: unique.length })}
        </button>
      )}
    </div>
  );
}
