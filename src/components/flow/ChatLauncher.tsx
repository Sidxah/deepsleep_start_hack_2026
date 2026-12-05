import { useState } from "react";
import { useT } from "@/i18n/ui";
import { pill } from "./classes";

/** Round icon that opens the question box. The box is not connected yet: it says so and sends nothing. */
export function ChatLauncher() {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [tried, setTried] = useState(false);
  return (
    <div className="pointer-events-none sticky bottom-5 mt-1 flex flex-col items-end gap-3">
      {open && (
        <form
          data-chat
          className="v3-float v3-chat-in pointer-events-auto flex w-full flex-col gap-[14px] rounded-[18px] border border-border bg-card pb-3 pl-[18px] pr-[14px] pt-4"
          onSubmit={(event) => { event.preventDefault(); setTried(true); }}
        >
          <input
            autoFocus
            aria-label={t("v3.chatPlaceholder")}
            placeholder={t("v3.chatPlaceholder")}
            className="v3-ctl w-full border-0 bg-transparent p-0 text-[16px] text-foreground outline-none placeholder:text-faint"
            value={text}
            onChange={(event) => { setText(event.target.value); setTried(false); }}
          />
          <div className="flex items-center gap-2">
            <button type="button" className={`${pill} pl-[10px]`} onClick={() => setTried(true)}>
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16"><path d="M8 3 V13 M3 8 H13" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
              {t("v3.chatAddBooklet")}
            </button>
            <span role="status" className="min-w-0 flex-1 text-right text-[13px] text-muted-foreground">{tried ? t("v3.chatSoon") : ""}</span>
            <button type="submit" aria-label={t("v3.chatSend")} className="v3-ctl flex size-9 flex-none cursor-pointer items-center justify-center rounded-full border-0 bg-primary text-primary-foreground">
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16"><path d="M8 13 V3 M4 7 L8 3 L12 7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
          </div>
        </form>
      )}
      <button
        type="button"
        aria-label={t("v3.chat")}
        title={t("v3.chat")}
        aria-expanded={open}
        className="v3-ctl v3-fab pointer-events-auto flex size-12 cursor-pointer items-center justify-center rounded-full border-0 bg-primary text-primary-foreground"
        onClick={() => setOpen(!open)}
      >
        {open ? (
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18"><path d="M4.5 4.5 L13.5 13.5 M13.5 4.5 L4.5 13.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
        ) : (
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 22 22"><path d="M4 4.5 H18 V15 H10 L6 18.5 V15 H4 Z" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" /></svg>
        )}
      </button>
    </div>
  );
}
