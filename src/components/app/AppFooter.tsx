import { useNavigate } from "@tanstack/react-router";
import { useAppState } from "./AppState";
import { useT } from "@/i18n/ui";
import { Button } from "@/components/ui/button";

export function AppFooter() {
  const t = useT();
  const { resetAll } = useAppState();
  const navigate = useNavigate();
  return (
    <footer className="mt-auto border-t bg-card">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <p className="min-w-0 text-sm text-muted-foreground">{t("app.demoNotice")}</p>
        <Button
          variant="outline"
          className="h-12 px-5 text-base"
          onClick={() => {
            resetAll();
            void navigate({ to: "/" });
          }}
        >
          {t("app.newConsultation")}
        </Button>
      </div>
    </footer>
  );
}
