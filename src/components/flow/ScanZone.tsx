import { useRef } from "react";
import { useT } from "@/i18n/ui";
import type { BookletReview } from "@/lib/contracts";
import { card, primaryBtn, textBtn } from "./classes";

interface Props {
  state: "idle" | "reading" | "failed";
  demoBooklets: BookletReview[];
  onFiles: (files: File[]) => void;
  onDemo: (review: BookletReview) => void;
}

function CameraIcon() {
  return (
    <svg aria-hidden="true" width="18" height="16" viewBox="0 0 18 16">
      <path d="M2 4 H5.2 L6.4 2 H11.6 L12.8 4 H16 V14 H2 Z" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      <circle cx="9" cy="8.8" r="2.7" fill="none" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

/** "Scan the booklet": a photo or a file fills in the form. The reading itself happens behind the facade. */
export function ScanZone({ state, demoBooklets, onFiles, onDemo }: Props) {
  const t = useT();
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className={`${card} px-[18px] py-4`}>
      <div className="flex items-center gap-4">
        <button type="button" className={`${primaryBtn} flex-none`} disabled={state === "reading"} onClick={() => input.current?.click()}>
          <CameraIcon />{t("v3.scan")}
        </button>
        <span role="status" className="text-[14px] text-muted-foreground">
          {state === "reading" ? t("booklet.reading") : state === "failed" ? <span className="text-destructive">{t("booklet.failed")}</span> : t("v3.scanHint")}
        </span>
        <input
          ref={input}
          type="file"
          accept="image/*,application/pdf"
          multiple
          hidden
          aria-label={t("v3.scan")}
          onChange={(event) => {
            const files = Array.from(event.target.files ?? []);
            event.target.value = "";
            if (files.length > 0) onFiles(files);
          }}
        />
      </div>
      {demoBooklets.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-hair pt-3 text-[13px] text-faint">
          <span>{t("v3.demo")}</span>
          {demoBooklets.map((review) => (
            <button key={review.reading.bookletId} type="button" className={`${textBtn} text-[13px]`} onClick={() => onDemo(review)}>
              {review.reading.bookletId}{review.reading.cantonInferred ? ` · ${review.reading.cantonInferred}` : ""}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
