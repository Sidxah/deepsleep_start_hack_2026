import { createFileRoute } from "@tanstack/react-router";
import { PagePlaceholder } from "@/components/app/PagePlaceholder";

export const Route = createFileRoute("/how-it-works")({
  head: () => ({ meta: [
    { title: "So funktioniert es | Impf-Navigator" },
    { name: "description", content: "Quellen und Arbeitsweise des Impf-Navigators für Schweizer Apotheken." },
    { property: "og:title", content: "So funktioniert es | Impf-Navigator" },
    { property: "og:description", content: "Quellen und Arbeitsweise des Impf-Navigators für Schweizer Apotheken." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: () => <PagePlaceholder titleKey="page.howItWorks" />,
});
