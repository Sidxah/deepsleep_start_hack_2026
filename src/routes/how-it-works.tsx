import { createFileRoute } from "@tanstack/react-router";
import { PagePlaceholder } from "@/components/app/PagePlaceholder";

export const Route = createFileRoute("/how-it-works")({
  head: () => ({ meta: [{ title: "Impf-Navigator" }] }),
  component: () => <PagePlaceholder titleKey="page.howItWorks" />,
});
