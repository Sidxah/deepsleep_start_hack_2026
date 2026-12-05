import { createFileRoute } from "@tanstack/react-router";
import { PagePlaceholder } from "@/components/app/PagePlaceholder";

export const Route = createFileRoute("/explain")({
  head: () => ({ meta: [
    { title: "Patienteninformation | Impf-Navigator" },
    { name: "description", content: "Patienteninformation zu Impfungen – Demo des Impf-Navigators." },
    { property: "og:title", content: "Patienteninformation | Impf-Navigator" },
    { property: "og:description", content: "Patienteninformation zu Impfungen – Demo des Impf-Navigators." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: () => <PagePlaceholder titleKey="page.explain" />,
});
