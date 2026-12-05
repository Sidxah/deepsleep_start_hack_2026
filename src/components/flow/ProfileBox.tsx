import type { PatientIdentity, RecordedAnswers } from "@/components/app/AppState";
import { validBirthDate } from "@/components/consultation/facts";
import { formatDateCH } from "@/i18n/display";
import { ui, useT, type UiKey } from "@/i18n/ui";
import type { BookletReview, FollowUpQuestion, PatientInput } from "@/lib/contracts";
import { useAppState } from "@/components/app/AppState";
import { render } from "@/lib/engine";
import { card, textBtn } from "./classes";

interface Props {
  /** The input as entered or read: of the result on the answer, of the booklet while it is being confirmed. */
  input: PatientInput;
  review: BookletReview | null;
  identity: PatientIdentity;
  questions: FollowUpQuestion[];
  answers: RecordedAnswers;
  /** No "Edit" button when the pharmacist is already on the form. */
  onEdit?: () => void;
}

/** "Patient" box above the contents: what was entered, as entered. No value is computed here. */
export function ProfileBox({ input, review, identity, questions, answers, onEdit }: Props) {
  const t = useT();
  const { lang } = useAppState();
  const name = [identity.firstName.trim(), identity.lastName.trim()].filter(Boolean).join(" ");
  const born = formatDateCH(review ? review.birthDate : validBirthDate(identity.birthDate));
  const age = input.ageYears !== null ? t("v3.years", { n: input.ageYears }) : "";
  const title = name || age || born || t("v3.patient");
  const rows: { key: string; label: string; value: string }[] = [];
  if (born && title !== born) rows.push({ key: "born", label: t("v3.born"), value: born });
  if (age && title !== age) rows.push({ key: "age", label: t("v3.age"), value: age });
  if (input.pharmacyCanton) rows.push({ key: "canton", label: t("v3.pharmacy"), value: `${t(`canton.${input.pharmacyCanton}`)} (${input.pharmacyCanton})` });
  if (!review) rows.push({ key: "vaccines", label: t("v3.vaccines"), value: input.requestedVaccines.length > 0 ? input.requestedVaccines.map((id) => t(`v3.short.${id}`)).join(", ") : t("v3.all") });
  if (review) rows.push({ key: "booklet", label: t("v3.booklet"), value: t("v3.entries", { n: review.entries.length }) });
  for (const question of questions) {
    const shortKey = question.field === "hasVaccinationRecord" ? "v3.record" : `situation.${question.field}`;
    const label = shortKey in ui ? t(shortKey as UiKey) : render(question.question, lang);
    const value = question.id in answers ? answers[question.id] : undefined;
    const choice = question.choices?.find((item) => item.value === value);
    const text = value === undefined || value === null ? t("v3.notAnswered")
      : value === "yes" || value === "no" || value === "unknown" ? t(`answer.${value}`)
      : choice ? render(choice.label, lang)
      : question.answerType === "date" ? formatDateCH(String(value)) : String(value);
    rows.push({ key: question.id, label, value: text });
  }
  return (
    <div id="profile" data-profile className={`${card} px-4 pb-2 pt-[14px]`}>
      <div className="flex items-baseline gap-2">
        <p className="text-[12.5px] text-faint">{t("v3.patient")}</p>
        <span className="flex-1" />
        {onEdit && <button type="button" className={`${textBtn} text-[13px]`} onClick={onEdit}>{t("common.edit")}</button>}
      </div>
      <p className="mb-2 mt-1 text-[17px] font-semibold leading-[1.3]">{title}</p>
      {rows.map((row) => (
        <div key={row.key} className="flex items-baseline justify-between gap-[10px] border-t border-hair py-[7px] text-[13.5px] leading-[1.35]">
          <span className="text-muted-foreground">{row.label}</span>
          <span className="text-right font-medium">{row.value}</span>
        </div>
      ))}
    </div>
  );
}
