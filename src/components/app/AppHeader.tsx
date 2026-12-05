import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { Search } from "lucide-react";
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
    <header className="border-b bg-card">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-3 px-4 py-3 sm:px-6">
        <Link to="/" className="min-w-0 truncate text-xl font-semibold tracking-tight text-foreground">
          {t("app.name")}
        </Link>
        <div className="ml-auto flex min-w-0 flex-wrap items-center gap-3">
          <Select
            value={pharmacyCanton ?? ""}
            onValueChange={(v) => setPharmacyCanton(v as CantonCode)}
          >
            <SelectTrigger id="pharmacy-canton" aria-label={t("header.canton")} className="h-12 w-60 text-base">
              <SelectValue placeholder={t("header.canton.none")} />
            </SelectTrigger>
            <SelectContent>
              {CANTON_CODES.map((c) => (
                <SelectItem key={c} value={c} className="min-h-11 text-base">
                  {c} – {t(`canton.${c}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div role="group" aria-label={t("header.lang")} className="flex overflow-hidden rounded-md border">
            {(["de", "fr"] as const).map((l) => (
              <button
                key={l}
                type="button"
                aria-pressed={lang === l}
                onClick={() => setLang(l)}
                className={`h-12 min-w-14 px-4 text-base font-semibold uppercase ${
                  lang === l ? "bg-primary text-primary-foreground" : "bg-card text-foreground hover:bg-muted"
                }`}
              >
                {l}
              </button>
            ))}
          </div>
          <Link
            to="/how-it-works"
            className="inline-flex h-12 items-center rounded-md px-3 text-base font-medium text-primary underline-offset-4 hover:underline"
          >
            {t("nav.howItWorks")}
          </Link>
        </div>
      </div>
      {!hideAsk && (
        <form onSubmit={submit} className="mx-auto flex w-full max-w-6xl gap-2 px-4 pb-3 sm:px-6">
          <div className="relative min-w-0 flex-1">
            <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={t("header.ask.placeholder")}
              aria-label={t("header.ask.submit")}
              className="h-12 w-full pl-10 text-base"
            />
          </div>
          <Button type="submit" className="h-12 shrink-0 px-6 text-base">
            {t("header.ask.submit")}
          </Button>
        </form>
      )}
    </header>
  );
}
