import { createFileRoute } from "@tanstack/react-router";
import { PagePlaceholder } from "@/components/app/PagePlaceholder";

export const Route = createFileRoute("/result")({
  head: () => ({ meta: [
    { title: "Ergebnis | Impf-Navigator" },
    { name: "description", content: "Ergebnis der Impfberatung – Demo des Impf-Navigators für Schweizer Apotheken." },
    { property: "og:title", content: "Ergebnis | Impf-Navigator" },
    { property: "og:description", content: "Ergebnis der Impfberatung – Demo des Impf-Navigators für Schweizer Apotheken." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: () => <PagePlaceholder titleKey="page.result" />,
});
