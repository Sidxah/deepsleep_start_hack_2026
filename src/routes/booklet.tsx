import { createFileRoute } from "@tanstack/react-router";
import { PagePlaceholder } from "@/components/app/PagePlaceholder";

export const Route = createFileRoute("/booklet")({
  head: () => ({ meta: [
    { title: "Impfausweis | Impf-Navigator" },
    { name: "description", content: "Impfausweis prüfen – Demo des Impf-Navigators für Schweizer Apotheken." },
    { property: "og:title", content: "Impfausweis | Impf-Navigator" },
    { property: "og:description", content: "Impfausweis prüfen – Demo des Impf-Navigators für Schweizer Apotheken." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: () => <PagePlaceholder titleKey="page.booklet" />,
});
