import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { CANTON_CODES, type CantonCode } from "@/lib/contracts";
import { useAppState } from "./AppState";
import { useT } from "@/i18n/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export function AppHeader() {
  const t = useT();
  const { lang, setLang, pharmacyCanton, setPharmacyCanton, setPendingQuestion } = useAppState();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const hideAsk = pathname.startsWith("/explain") || pathname.startsWith("/info/");
  const [text, setText] = useState("");

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const q = text.trim();
    if (!q) return;
    setPendingQuestion(q);
    setText("");
    void navigate({ to: "/consultation" });
  };

  return (
    <header className="border-b bg-background">
      <div className="app-header-bar mx-auto flex h-14 w-full max-w-[1200px] items-center gap-4 px-4 lg:px-6">
        <div className="flex shrink-0 items-baseline gap-2">
          <Link to="/" className="text-base font-semibold text-foreground">{t("app.name")}</Link>
          <span className="hidden text-xs font-medium text-muted-foreground min-[1024px]:inline">{t("brand.signature")}</span>
        </div>
        <div className="ml-auto flex min-w-0 items-center gap-3">
          <Select
            value={pharmacyCanton ?? ""}
            onValueChange={(v) => setPharmacyCanton(v as CantonCode)}
          >
            <SelectTrigger id="pharmacy-canton" aria-label={t("header.canton")} className="header-canton h-(--control-size) w-[216px] text-base">
              <SelectValue placeholder={t("header.canton.none")} />
            </SelectTrigger>
            <SelectContent>
              {CANTON_CODES.map((c) => (
                <SelectItem key={c} value={c} className="min-h-(--control-size) text-base">
                  <span className="font-mono">{c}</span> – {t(`canton.${c}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div role="group" aria-label={t("header.lang")} className="flex shrink-0 rounded-md border">
            {(["de", "fr"] as const).map((l) => (
              <Button
                key={l}
                type="button"
                aria-pressed={lang === l}
                onClick={() => setLang(l)}
                variant="ghost"
                className={`h-(--control-size) min-w-(--control-size) rounded-none px-3 text-sm font-medium uppercase first:rounded-l-sm last:rounded-r-sm ${
                  lang === l ? "bg-primary text-primary-foreground" : "bg-background text-foreground"
                }`}
              >
                {l}
              </Button>
            ))}
          </div>
          <Link
            to="/how-it-works"
            className="header-how inline-flex h-(--control-size) shrink-0 items-center text-sm font-medium text-primary underline-offset-4 hover:underline"
          >
            {t("nav.howItWorks")}
          </Link>
        </div>
      </div>
      {!hideAsk && (
        <form onSubmit={submit} className="mx-auto flex h-(--control-size) w-full max-w-[1200px] gap-2 px-4 lg:px-6">
          <div className="min-w-0 flex-1">
            <Input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={t("header.ask.placeholder")}
              aria-label={t("header.ask.submit")}
              className="h-(--control-size) w-full text-base"
            />
          </div>
          <Button type="submit" className="h-(--control-size) shrink-0 px-4 text-base">
            {t("header.ask.submit")}
          </Button>
        </form>
      )}
    </header>
  );
}
