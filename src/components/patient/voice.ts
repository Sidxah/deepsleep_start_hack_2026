import { toast } from "sonner";
import { translate } from "@/i18n/ui";
import type { MandatoryLang } from "@/lib/contracts";

export function voicePlaceholder(_text: string, lang: MandatoryLang) {
  // TODO(tech lead): ElevenLabs
  toast(translate(lang, "patient.voicePending"));
}