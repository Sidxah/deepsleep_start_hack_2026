import { useT, type UiKey } from "@/i18n/ui";

export function PagePlaceholder({ titleKey }: { titleKey: UiKey }) {
  const t = useT();
  return (
    <section className="mx-auto w-full max-w-5xl px-6 py-10">
      <h1 className="text-3xl font-semibold tracking-tight">{t(titleKey)}</h1>
      <p className="mt-3 text-muted-foreground">{t("page.placeholder")}</p>
    </section>
  );
}
