import { useNavigate } from "@tanstack/react-router";
import { useAppState } from "./AppState";
import { useT } from "@/i18n/ui";
import { Button } from "@/components/ui/button";
import { DeepSleepMark } from "@/components/brand/DeepSleepMark";

export function AppFooter() {
  const t = useT();
  const { resetAll } = useAppState();
  const navigate = useNavigate();
  return (
    <footer className="mt-auto border-t bg-background">
      <div className="mx-auto flex w-full max-w-[1200px] flex-wrap items-center justify-between gap-3 px-4 py-2 lg:px-6">
        <p className="min-w-0 flex-1 basis-[640px] text-xs leading-relaxed text-muted-foreground">
          {t("app.name")} · {t("brand.by")} <DeepSleepMark /> · {t("brand.event")} · {t("app.demoNotice")}
        </p>
        <Button
          variant="outline"
          className="h-11 px-3 text-sm"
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
