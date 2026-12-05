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
    if (key) document.title = `${translate(lang, key)} | ${translate(lang, "app.name")}`;
  }, [pathname, lang]);
  return null;
}
