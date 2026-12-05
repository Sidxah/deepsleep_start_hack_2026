import { createFileRoute } from "@tanstack/react-router";
import { PagePlaceholder } from "@/components/app/PagePlaceholder";

export const Route = createFileRoute("/info/$vaccineId")({
  head: () => ({ meta: [{ title: "Impf-Navigator" }] }),
  component: () => <PagePlaceholder titleKey="page.info" />,
});
