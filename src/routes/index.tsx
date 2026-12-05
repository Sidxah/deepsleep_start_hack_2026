import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Camera, ClipboardPlus, MapPin, MessageCircle } from "lucide-react";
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
    <section className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
      <h1 className="max-w-4xl text-3xl font-semibold leading-tight text-foreground">{t("home.title")}</h1>
      <p className="mt-3 text-lg text-muted-foreground">{t("home.subtitle")}</p>

      <div className="mt-7 grid grid-cols-1 gap-4 [@media(orientation:landscape)_and_(min-width:640px)]:grid-cols-2">
        <Button asChild variant="outline" className="group h-auto min-h-40 min-w-0 justify-start whitespace-normal border-border bg-card p-6 text-left shadow-none">
          <Link to="/booklet">
            <div className="flex min-w-0 flex-1 flex-col items-start gap-4">
              <Camera aria-hidden className="size-9! text-primary" />
              <div className="min-w-0">
                <h2 className="text-xl font-semibold leading-snug">{t("home.scan.title")}</h2>
                <p className="mt-2 text-base font-normal leading-relaxed text-muted-foreground">{t("home.scan.desc")}</p>
              </div>
            </div>
            <ArrowRight aria-hidden className="ml-3 size-6! text-primary" />
          </Link>
        </Button>
        <Button asChild variant="outline" className="group h-auto min-h-40 min-w-0 justify-start whitespace-normal border-border bg-card p-6 text-left shadow-none">
          <Link to="/consultation">
            <div className="flex min-w-0 flex-1 flex-col items-start gap-4">
              <ClipboardPlus aria-hidden className="size-9! text-primary" />
              <div className="min-w-0">
                <h2 className="text-xl font-semibold leading-snug">{t("home.new.title")}</h2>
                <p className="mt-2 text-base font-normal leading-relaxed text-muted-foreground">{t("home.new.desc")}</p>
              </div>
            </div>
            <ArrowRight aria-hidden className="ml-3 size-6! text-primary" />
          </Link>
        </Button>
      </div>

      {!pharmacyCanton && (
        <div className="mt-5 flex flex-wrap items-center gap-3 border-l-4 border-primary py-2 pl-4" role="status">
          <MapPin aria-hidden className="size-5 shrink-0 text-primary" />
          <p className="min-w-0 flex-1 basis-64 text-base">{t("home.noCanton")}</p>
          <Button variant="outline" className="h-12 whitespace-normal text-base" onClick={() => document.getElementById("pharmacy-canton")?.focus()}>
            {t("header.canton.none")}
          </Button>
        </div>
      )}

      <div className="mt-7">
        <h2 className="mb-3 text-base font-semibold text-muted-foreground">{t("home.examples")}</h2>
        <div className="flex flex-col items-start gap-2">
          {(["home.ex1", "home.ex2", "home.ex3"] as const).map((key) => (
            <Button key={key} asChild variant="outline" className="h-auto min-h-12 max-w-full justify-start whitespace-normal border-border bg-card px-4 py-3 text-left text-base font-normal shadow-none">
              <Link to="/consultation" onClick={() => setPendingQuestion(t(key))}>
                <MessageCircle aria-hidden className="mt-1 self-start text-primary" />
                <span className="min-w-0 leading-relaxed">{t(key)}</span>
                <ArrowRight aria-hidden className="ml-2 text-primary" />
              </Link>
            </Button>
          ))}
        </div>
      </div>
      <Button asChild variant="link" className="mt-5 h-auto min-h-12 max-w-full justify-start whitespace-normal px-0 text-base">
        <Link to="/how-it-works">{t("nav.howItWorks")}<ArrowRight aria-hidden /></Link>
      </Button>
    </section>
  );
}
