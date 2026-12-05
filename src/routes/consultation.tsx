import { createFileRoute } from "@tanstack/react-router";
import { PagePlaceholder } from "@/components/app/PagePlaceholder";

export const Route = createFileRoute("/consultation")({
  head: () => ({ meta: [
    { title: "Beratung | Impf-Navigator" },
    { name: "description", content: "Impfberatung für Schweizer Apotheken – Demo des Impf-Navigators." },
    { property: "og:title", content: "Beratung | Impf-Navigator" },
    { property: "og:description", content: "Impfberatung für Schweizer Apotheken – Demo des Impf-Navigators." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: () => <PagePlaceholder titleKey="page.consultation" />,
});
