import { useEffect } from "react";
import { useRouterState } from "@tanstack/react-router";
import { useAppState } from "./AppState";
import { translate, type UiKey } from "@/i18n/ui";

const pageKeys: Record<string, UiKey> = {
  "/": "page.home", "/consultation": "page.consultation", "/result": "page.result",
  "/booklet": "page.booklet", "/explain": "page.explain", "/how-it-works": "page.howItWorks",
};

/** Route heads remain SSR metadata; the in-memory UI language updates the browser title. */
export function LanguagePageTitle() {
  const { lang } = useAppState();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  useEffect(() => {
    const key = pathname.startsWith("/info/") ? "page.info" : pageKeys[pathname];
    if (!key) return;
    const title = `${translate(lang, key)} | ${translate(lang, "app.name")}`;
    const sync = () => { if (document.title !== title) document.title = title; };
    // HeadContent can commit its initial route title after this effect, including
    // on language-context updates. Observe that writer rather than racing it.
    const observer = new MutationObserver(sync);
    observer.observe(document.head, { childList: true, subtree: true, characterData: true });
    sync();
    return () => observer.disconnect();
  }, [pathname, lang]);
  return null;
}
