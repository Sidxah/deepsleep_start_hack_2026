import { createFileRoute, Link } from "@tanstack/react-router";
import { useAppState } from "@/components/app/AppState";
import { Button } from "@/components/ui/button";
import { useT } from "@/i18n/ui";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "Start | Impf-Navigator" },
    { name: "description", content: "Impfberatung starten oder Impfausweis prüfen – mit Quelle, Version und Datum. Demo für Schweizer Apotheken." },
    { property: "og:title", content: "Start | Impf-Navigator" },
    { property: "og:description", content: "Impfberatung starten oder Impfausweis prüfen – mit Quelle, Version und Datum. Demo für Schweizer Apotheken." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: HomePage,
});

export function HomePage() {
  const t = useT();
  const { pharmacyCanton, setPendingQuestion } = useAppState();

  return (
    <section className="mx-auto grid w-full max-w-[1200px] grid-cols-12 gap-x-6 gap-y-6 px-4 py-6 lg:px-6">
      <div className="col-span-12">
        <h1 className="text-[26px] font-semibold leading-tight text-foreground">{t("home.title")}</h1>
        <p className="mt-2 text-base text-muted-foreground">{t("home.subtitle")}</p>
      </div>

      <div className="col-span-12 grid grid-cols-1 gap-4 min-[700px]:grid-cols-2">
        <div className="home-action flex h-24 min-w-0 items-center gap-3 border-y py-3">
          <div className="min-w-0 flex-1">
            <h2 id="scan-action-title" className="text-base font-semibold leading-snug">{t("home.scan.title")}</h2>
            <p title={t("home.scan.desc")} className="mt-1 truncate text-sm text-muted-foreground">{t("home.scan.desc")}</p>
          </div>
          <Button asChild variant="outline" className="shrink-0" aria-describedby="scan-action-title">
            <Link to="/booklet">{t("home.scan")}</Link>
          </Button>
        </div>
        <div className="home-action flex h-24 min-w-0 items-center gap-3 border-y py-3">
          <div className="min-w-0 flex-1">
            <h2 id="start-action-title" className="text-base font-semibold leading-snug">{t("home.new.title")}</h2>
            <p title={t("home.new.desc")} className="mt-1 truncate text-sm text-muted-foreground">{t("home.new.desc")}</p>
          </div>
          <Button asChild className="shrink-0" aria-describedby="start-action-title">
            <Link to="/consultation">{t("home.start")}</Link>
          </Button>
        </div>
      </div>

      {!pharmacyCanton && (
        <div className="col-span-12 flex min-w-0 items-center gap-3 border-l-2 border-primary pl-3" role="status">
          <p title={t("home.noCanton")} className="min-w-0 flex-1 truncate text-sm text-muted-foreground">{t("home.noCanton")}</p>
          <Button variant="link" className="h-11 shrink-0 px-2 text-sm" onClick={() => document.getElementById("pharmacy-canton")?.focus()}>
            {t("header.canton.none")}
          </Button>
        </div>
      )}

      <div className="col-span-12">
        <h2 className="mb-2 text-base font-semibold">{t("home.examples")}</h2>
        <ul className="divide-y border-y">
          {(["home.ex1", "home.ex2", "home.ex3"] as const).map((key) => (
            <li key={key}>
              <Link className="flex min-h-11 items-center py-3 text-base leading-relaxed text-primary underline-offset-4 hover:underline" to="/consultation" onClick={() => setPendingQuestion(t(key))}>
                {t(key)}
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <Link className="col-span-12 flex min-h-11 items-center justify-self-start text-sm text-primary underline-offset-4 hover:underline" to="/how-it-works">{t("nav.howItWorks")}</Link>
    </section>
  );
}
