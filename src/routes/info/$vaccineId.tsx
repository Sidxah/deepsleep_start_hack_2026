import { createFileRoute } from "@tanstack/react-router";
import { PagePlaceholder } from "@/components/app/PagePlaceholder";

export const Route = createFileRoute("/info/$vaccineId")({
  head: () => ({ meta: [
    { title: "Information zur Impfung | Impf-Navigator" },
    { name: "description", content: "Neutrale Information zur Impfung – Demo des Impf-Navigators." },
    { property: "og:title", content: "Information zur Impfung | Impf-Navigator" },
    { property: "og:description", content: "Neutrale Information zur Impfung – Demo des Impf-Navigators." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: () => <PagePlaceholder titleKey="page.info" />,
});
