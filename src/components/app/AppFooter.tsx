import { useT } from "@/i18n/ui";

/** One line: the demo notice. "New patient" lives in the header. */
export function AppFooter() {
  const t = useT();
  return (
    <footer className="mt-auto flex-none px-7 pb-[14px] pt-2 text-center text-[12.5px] text-faint">
      {t("app.demoNotice")}
    </footer>
  );
}
