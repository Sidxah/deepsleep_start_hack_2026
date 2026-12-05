import { useAppState } from "@/components/app/AppState";
import { useT } from "@/i18n/ui";
import type { AppliedConflict } from "@/lib/contracts";
import { render } from "@/lib/engine";
import { citationRef } from "./SourceLine";

/** Two sources that disagree, side by side, then the answer the engine applied. */
export function ConflictSides({ conflict: appliedConflict }: { conflict: AppliedConflict }) {
  const t = useT();
  const { lang } = useAppState();
  const { conflict, applied, valueLabels } = appliedConflict;
  return (
    <div data-conflict={conflict.id}>
      <div className="flex gap-[10px]">
        {conflict.values.map((side, i) => (
          <div key={`${side.sourceId}-${i}`} className="min-w-0 flex-1 break-words rounded-[12px] bg-soft px-[14px] py-3">
            <p className="text-[13px] text-muted-foreground">{valueLabels?.[i] ? render(valueLabels[i], lang) : side.sourceId}</p>
            <p className="text-[16px] font-semibold">{side.value}</p>
            {side.citation ? (
              <>
                <p lang={side.citation.quoteLang} className="mt-1 text-[13px] text-muted-foreground">“{side.citation.quote}”</p>
                <p className="mt-[2px] text-[12.5px] text-faint">
                  {citationRef(side.citation, t)} · {side.citation.version}
                </p>
              </>
            ) : (
              <p className="mt-1 text-[13px] text-muted-foreground">{t("citation.unavailable")}</p>
            )}
          </div>
        ))}
      </div>
      <p className="mt-[10px] text-[15px] font-semibold">{render(applied, lang)}</p>
    </div>
  );
}
