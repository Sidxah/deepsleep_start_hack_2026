/**
 * answers.ts: every sentence the pharmacist or the patient reads in an ANSWER.
 *
 * - The engine never returns text, only `TemplateRef { key, params }`. `render(ref, lang)` turns it
 *   into a sentence. No LLM writes or rewrites any of these sentences.
 * - One function per sentence. German and French are mandatory at compile time (`Sentence<P>`);
 *   English and Italian are optional and fall back to German.
 * - Parameters are language-independent: ISO dates, numbers, vaccine ids, canton codes.
 *   Formatting (dd.mm.yyyy, plurals, vaccine names) happens here.
 * - Neutral: generic vaccine names only, never a brand. Swiss spelling: no "ß".
 * - French terms are NOT taken from an official French document (the data pack has none):
 *   to be validated by C and the mentors.
 * - Pure module: no network call and no environment access.
 * - B1-0 scope: only the keys the mocks need. B3 adds the engine's keys.
 */
import type { Lang, MandatoryLang, TemplateParams, TemplateRef, VaccineId } from "@/lib/contracts";
import { formatDate, joinList, plural } from "./format";

/** One sentence: mandatory in DE and FR, optional in EN and IT. */
export type Sentence<P> = { [L in MandatoryLang]: (p: P) => string } & Partial<
  Record<"en" | "it", (p: P) => string>
>;

/** Declares a sentence and pins its parameter type. */
const s = <P extends TemplateParams = Record<string, never>>(sentence: Sentence<P>) => sentence;

// ───────────────────────────── Vaccine names (generic, never a brand) ─────────────────────────────

const vaccineNames: Record<VaccineId, Record<MandatoryLang, string>> = {
  influenza: { de: "Grippe", fr: "grippe" },
  covid19: { de: "Covid-19", fr: "COVID-19" },
  tbe: { de: "FSME", fr: "encéphalite à tiques (FSME)" },
  zoster: { de: "Gürtelrose (Herpes Zoster)", fr: "zona" },
  dtp_booster: { de: "Diphtherie-Tetanus", fr: "diphtérie-tétanos" },
  pneumococcal: { de: "Pneumokokken", fr: "pneumocoques" },
  meningococcal: { de: "Meningokokken", fr: "méningocoques" },
  rsv: { de: "RSV", fr: "VRS" },
};

function vaccineName(id: string, lang: MandatoryLang): string {
  return Object.prototype.hasOwnProperty.call(vaccineNames, id)
    ? vaccineNames[id as VaccineId][lang]
    : id;
}

/** "zoster,influenza" -> "Gürtelrose (Herpes Zoster) und Grippe". */
function vaccineList(ids: string, lang: MandatoryLang): string {
  const names = ids
    .split(",")
    .map((id) => id.trim())
    .filter((id) => id.length > 0)
    .map((id) => vaccineName(id, lang));
  return joinList(lang, names);
}

/** "25-64:20|65+:10" -> list of { from, to, years } (see describeRule in src/lib/engine.ts). */
function parseBands(bands: string): { from: string; to: string | null; years: number }[] {
  return bands
    .split("|")
    .filter((band) => band.length > 0)
    .map((band) => {
      const [range = "", years = "0"] = band.split(":");
      const open = range.endsWith("+");
      const [from = "", to = ""] = open ? [range.slice(0, -1)] : range.split("-");
      return { from, to: open ? null : to, years: Number(years) };
    });
}

const yearsDe = (n: number) => `${n} ${plural("de", n, "Jahr", "Jahre")}`;
const yearsFr = (n: number) => `${n} ${plural("fr", n, "an", "ans")}`;
const yearsDeDative = (n: number) => `${n} ${plural("de", n, "Jahr", "Jahren")}`;
const monthsDe = (n: number) => `${n} ${plural("de", n, "Monat", "Monate")}`;
const monthsDeDative = (n: number) => `${n} ${plural("de", n, "Monat", "Monaten")}`;
const monthsFr = (n: number) => `${n} mois`;

// ───────────────────────────── Sentence registry ─────────────────────────────

export const sentences = {
  // ── Fallback (unknown key in production) ──
  "fallback.information_missing": s({
    de: () => "Information fehlt. Bitte in den Quellen prüfen.",
    fr: () => "Information manquante. À vérifier dans les sources.",
  }),

  // ── One-line reasons on a card ──
  "reason.booster_due_since": s<{ date: string }>({
    de: (p) => `Auffrischimpfung fällig seit ${formatDate(p.date)}.`,
    fr: (p) => `Rappel dû depuis le ${formatDate(p.date)}.`,
  }),
  "reason.due_since": s<{ date: string }>({
    de: (p) => `Impfung möglich seit ${formatDate(p.date)}.`,
    fr: (p) => `Vaccination possible depuis le ${formatDate(p.date)}.`,
  }),
  "reason.flu_yearly_no_dose_this_season": s<{ lastDose: string }>({
    de: (p) =>
      `Jährliche Impfung: letzte Dosis am ${formatDate(p.lastDose)}, keine Dosis für die laufende Saison eingetragen.`,
    fr: (p) =>
      `Vaccination annuelle : dernière dose le ${formatDate(p.lastDose)}, aucune dose inscrite pour la saison en cours.`,
  }),
  "reason.next_dose_from": s<{ dose: number; date: string }>({
    de: (p) => `Noch nicht fällig: ${p.dose}. Dosis ab ${formatDate(p.date)}.`,
    fr: (p) => `Pas encore dû : dose ${p.dose} à partir du ${formatDate(p.date)}.`,
  }),
  "reason.single_conjugate_dose_from_age": s<{ minAge: number }>({
    de: (p) =>
      `Ab ${yearsDeDative(p.minAge)}: einmalig 1 Dosis eines konjugierten Impfstoffs (PCV). Keine Dosis eingetragen.`,
    fr: (p) =>
      `Dès ${yearsFr(p.minAge)} : 1 dose unique d'un vaccin conjugué (PCV). Aucune dose inscrite.`,
  }),
  "reason.tbe_section_not_photographed": s({
    de: () => "Die FSME-Seite des Impfausweises wurde nicht fotografiert: Status unbekannt.",
    fr: () => "La page FSME du carnet n'a pas été photographiée : statut inconnu.",
  }),
  "reason.rsv_65_74_high_risk_only": s({
    de: () =>
      "Zwischen 65 und 74 Jahren nur bei hohem Risiko für eine schwere RSV-Erkrankung empfohlen: Risikofaktoren erfragen.",
    fr: () =>
      "Entre 65 et 74 ans, recommandé seulement en cas de risque élevé de forme grave de VRS : demander les facteurs de risque.",
  }),
  "reason.not_indicated_from_inputs": s({
    de: () => "Aus den erfassten Angaben ergibt sich keine Indikation.",
    fr: () => "Aucune indication ne ressort des informations saisies.",
  }),
  "reason.flu_optional_private": s({
    de: () =>
      "Keine Standardempfehlung für diese Person. Die Impfung kann auf Wunsch in Betracht gezogen werden.",
    fr: () =>
      "Pas de recommandation standard pour cette personne. La vaccination peut être envisagée sur demande.",
  }),
  "reason.zoster_under_age_only_with_immunodeficiency": s<{ minAge: number; riskMinAge: number }>({
    de: (p) =>
      `Unter ${yearsDeDative(p.minAge)} nur bei Immunschwäche (ab ${yearsDeDative(p.riskMinAge)}).`,
    fr: (p) =>
      `Avant ${yearsFr(p.minAge)}, seulement en cas d'immunodéficience (dès ${yearsFr(p.riskMinAge)}).`,
  }),
  "reason.zoster_immunodeficiency_from_age": s<{ riskMinAge: number }>({
    de: (p) => `Immunschwäche ab ${yearsDeDative(p.riskMinAge)}: 2 Dosen vorgesehen.`,
    fr: (p) => `Immunodéficience dès ${yearsFr(p.riskMinAge)} : 2 doses prévues.`,
  }),
  "reason.ask_risk_factors": s({
    de: () => "Information fehlt: Risikofaktoren und Impfstatus erfragen.",
    fr: () => "Information manquante : demander les facteurs de risque et le statut vaccinal.",
  }),
  "reason.no_rule_in_mock_knowledge": s({
    de: () =>
      "Information fehlt: Die Demo-Wissensbasis enthält für diese Angaben noch keine geprüfte Regel.",
    fr: () =>
      "Information manquante : la base de démonstration ne contient pas encore de règle vérifiée pour ces informations.",
  }),
  "reason.booster_due_both_readings": s<{ a: string; b: string }>({
    de: (p) =>
      `Auffrischimpfung fällig bei beiden Lesarten des Datums (seit ${formatDate(p.a)} oder seit ${formatDate(p.b)}).`,
    fr: (p) =>
      `Rappel dû selon les deux lectures de la date (depuis le ${formatDate(p.a)} ou depuis le ${formatDate(p.b)}).`,
  }),
  "reason.up_to_date_until": s<{ date: string }>({
    de: (p) => `Aktuell. Nächste Auffrischimpfung ab ${formatDate(p.date)}.`,
    fr: (p) => `À jour. Prochain rappel à partir du ${formatDate(p.date)}.`,
  }),

  // ── OKP coverage ──
  "coverage.indication_matched": s({
    de: () => "OKP-Indikation erfüllt.",
    fr: () => "Indication prise en charge par l'assurance de base.",
  }),
  "coverage.covered_with_medical_order": s({
    de: () => "OKP-Übernahme nur auf ärztliche Anordnung.",
    fr: () => "Prise en charge par l'assurance de base seulement sur ordonnance médicale.",
  }),
  "coverage.no_indication_matched": s({
    de: () => "Keine OKP-Indikation trifft auf die erfassten Angaben zu.",
    fr: () => "Aucune indication de l'assurance de base ne correspond aux informations saisies.",
  }),
  "coverage.rsv_adults_not_covered": s({
    de: () => "Keine OKP-Übernahme der RSV-Impfung für Erwachsene (ausser in der Schwangerschaft).",
    fr: () =>
      "Pas de prise en charge du vaccin contre le VRS pour les adultes par l'assurance de base, sauf pendant la grossesse.",
  }),
  "coverage.unknown": s({
    de: () => "OKP-Übernahme nicht bestimmt: Information fehlt.",
    fr: () => "Prise en charge par l'assurance de base non déterminée : information manquante.",
  }),

  // ── "Show calculation" steps ──
  "calc.last_dose": s<{ date: string }>({
    de: (p) => `Letzte eingetragene Dosis: ${formatDate(p.date)}.`,
    fr: (p) => `Dernière dose inscrite : ${formatDate(p.date)}.`,
  }),
  "calc.dose_number_on": s<{ dose: number; date: string }>({
    de: (p) => `${p.dose}. Dosis am ${formatDate(p.date)}.`,
    fr: (p) => `Dose ${p.dose} le ${formatDate(p.date)}.`,
  }),
  "calc.age_at_dose": s<{ age: number }>({
    de: (p) => `Alter bei dieser Dosis: ${yearsDe(p.age)}.`,
    fr: (p) => `Âge lors de cette dose : ${yearsFr(p.age)}.`,
  }),
  "calc.interval_by_age_at_dose": s<{ fromAge: number; toAge: number; years: number }>({
    de: (p) => `Dosis im Alter von ${p.fromAge}–${p.toAge} Jahren: Intervall ${yearsDe(p.years)}.`,
    fr: (p) =>
      `Dose reçue entre ${p.fromAge} et ${p.toAge} ans : intervalle de ${yearsFr(p.years)}.`,
  }),
  "calc.interval_rule_years": s<{ years: number }>({
    de: (p) => `Regel: Auffrischimpfung alle ${yearsDe(p.years)}.`,
    fr: (p) => `Règle : rappel tous les ${yearsFr(p.years)}.`,
  }),
  "calc.interval_rule_months": s<{ months: number }>({
    de: (p) => `Regel: Mindestabstand ${monthsDe(p.months)} seit der letzten Dosis.`,
    fr: (p) => `Règle : intervalle minimal de ${monthsFr(p.months)} depuis la dernière dose.`,
  }),
  "calc.series_spacing_months": s<{ doses: number; months: number }>({
    de: (p) => `Regel: ${p.doses} Dosen im Abstand von ${monthsDeDative(p.months)}.`,
    fr: (p) => `Règle : ${p.doses} doses à ${monthsFr(p.months)} d'intervalle.`,
  }),
  "calc.repeat_yearly": s({
    de: () => "Regel: Impfung jährlich wiederholen.",
    fr: () => "Règle : répéter la vaccination chaque année.",
  }),
  "calc.add_years": s<{ from: string; years: number; result: string }>({
    de: (p) => `${formatDate(p.from)} + ${yearsDe(p.years)} = ${formatDate(p.result)}.`,
    fr: (p) => `${formatDate(p.from)} + ${yearsFr(p.years)} = ${formatDate(p.result)}.`,
  }),
  "calc.add_months": s<{ from: string; months: number; result: string }>({
    de: (p) => `${formatDate(p.from)} + ${monthsDe(p.months)} = ${formatDate(p.result)}.`,
    fr: (p) => `${formatDate(p.from)} + ${monthsFr(p.months)} = ${formatDate(p.result)}.`,
  }),
  "calc.no_dose_this_season": s<{ lastDose: string }>({
    de: (p) =>
      `Seit dem ${formatDate(p.lastDose)} ist keine Dosis eingetragen: Impfung für die laufende Saison fällig.`,
    fr: (p) =>
      `Aucune dose inscrite depuis le ${formatDate(p.lastDose)} : vaccination due pour la saison en cours.`,
  }),
  "calc.date_reached": s<{ date: string; today: string }>({
    de: (p) => `${formatDate(p.date)} liegt vor dem ${formatDate(p.today)} (heute): fällig.`,
    fr: (p) =>
      `Le ${formatDate(p.date)} est antérieur au ${formatDate(p.today)} (aujourd'hui) : dû.`,
  }),
  "calc.date_not_reached": s<{ date: string; today: string }>({
    de: (p) =>
      `${formatDate(p.date)} liegt nach dem ${formatDate(p.today)} (heute): noch nicht fällig.`,
    fr: (p) =>
      `Le ${formatDate(p.date)} est postérieur au ${formatDate(p.today)} (aujourd'hui) : pas encore dû.`,
  }),
  "calc.ambiguous_date": s<{ a: string; b: string }>({
    de: (p) =>
      `Datum der letzten Dosis nicht eindeutig lesbar: ${formatDate(p.a)} oder ${formatDate(p.b)}.`,
    fr: (p) =>
      `Date de la dernière dose difficile à lire : ${formatDate(p.a)} ou ${formatDate(p.b)}.`,
  }),
  "calc.reading_gives": s<{ reading: string; years: number; result: string }>({
    de: (p) => `Lesart ${formatDate(p.reading)}: + ${yearsDe(p.years)} = ${formatDate(p.result)}.`,
    fr: (p) =>
      `Lecture ${formatDate(p.reading)} : + ${yearsFr(p.years)} = ${formatDate(p.result)}.`,
  }),
  "calc.both_readings_reached": s<{ today: string }>({
    de: (p) =>
      `Beide Daten liegen vor dem ${formatDate(p.today)} (heute): fällig, unabhängig von der Lesart.`,
    fr: (p) =>
      `Les deux dates sont antérieures au ${formatDate(p.today)} (aujourd'hui) : dû, quelle que soit la lecture.`,
  }),

  // ── Conflicts ──
  "conflict.applied_cantonal_text_doctor": s({
    de: () => "Restriktivste Antwort angewendet (kantonaler Text): Ärztin oder Arzt nötig.",
    fr: () => "Réponse la plus restrictive appliquée (texte cantonal) : médecin nécessaire.",
  }),
  "conflict.applied_cantonal_min_age": s<{ minAge: number }>({
    de: (p) => `Kantonaler Text angewendet: in der Apotheke ab ${yearsDeDative(p.minAge)}.`,
    fr: (p) => `Texte cantonal appliqué : en pharmacie dès ${yearsFr(p.minAge)}.`,
  }),
  "conflict.no_impact_for_this_person": s({
    de: () => "Quellen weichen voneinander ab, ohne Einfluss auf die Antwort für diese Person.",
    fr: () => "Les sources diffèrent, sans effet sur la réponse pour cette personne.",
  }),

  // ── Doctor / medical order reasons ──
  "doctor.not_on_cantonal_list": s<{ canton: string }>({
    de: (p) =>
      `Kanton ${p.canton}: Impfung nicht auf der kantonalen Liste für Apotheken. Ärztin oder Arzt nötig.`,
    fr: (p) =>
      `Canton ${p.canton} : vaccin absent de la liste cantonale pour les pharmacies. Médecin nécessaire.`,
  }),
  "doctor.below_cantonal_min_age": s<{ canton: string; minAge: number }>({
    de: (p) =>
      `Kanton ${p.canton}: in der Apotheke erst ab ${yearsDeDative(p.minAge)}. Ärztin oder Arzt nötig.`,
    fr: (p) =>
      `Canton ${p.canton} : en pharmacie seulement dès ${yearsFr(p.minAge)}. Médecin nécessaire.`,
  }),
  "doctor.immunodeficiency_medical_order": s({
    de: () => "Immunschwäche: OKP-Übernahme in der Apotheke nur auf ärztliche Anordnung.",
    fr: () =>
      "Immunodéficience : prise en charge en pharmacie par l'assurance de base seulement sur ordonnance médicale.",
  }),

  // ── "I don't know, check X" ──
  "check.cantonal_text": s<{ title: string; url: string }>({
    de: (p) => `Im kantonalen Text prüfen: ${p.title} (${p.url}).`,
    fr: (p) => `À vérifier dans le texte cantonal : ${p.title} (${p.url}).`,
  }),
  "check.answer_follow_ups": s({
    de: () => "Zuerst die offenen Fragen beantworten.",
    fr: () => "Répondre d'abord aux questions ouvertes.",
  }),
  "check.canton_missing": s({
    de: () =>
      "Für diesen Kanton liegt keine Regel vor: beim Kantonsapothekeramt oder im kantonalen Text prüfen.",
    fr: () =>
      "Aucune règle disponible pour ce canton : vérifier auprès du pharmacien cantonal ou dans le texte cantonal.",
  }),
  "check.tbe_status_and_exposure": s({
    de: () => "FSME-Seite des Impfausweises und Zeckenexposition erfragen.",
    fr: () => "Demander la page FSME du carnet et l'exposition aux tiques.",
  }),
  "check.product_information": s<{ url: string }>({
    de: (p) => `Fachinformation des Produkts prüfen: ${p.url}.`,
    fr: (p) => `Consulter l'information professionnelle du produit : ${p.url}.`,
  }),
  "check.travel_medicine": s({
    de: () => "Reisemedizinische Empfehlungen prüfen: www.healthytravel.ch.",
    fr: () => "Consulter les recommandations de médecine des voyages : www.healthytravel.ch.",
  }),

  // ── Follow-up questions ──
  "question.age_years": s({
    de: () => "Wie alt ist die Person (in Jahren)?",
    fr: () => "Quel âge a la personne (en années) ?",
  }),
  "question.pharmacy_canton": s({
    de: () => "In welchem Kanton befindet sich die Apotheke?",
    fr: () => "Dans quel canton se trouve la pharmacie ?",
  }),
  "question.immunodeficiency": s({
    de: () => "Besteht eine Immunschwäche oder eine immunsuppressive Behandlung?",
    fr: () => "Y a-t-il une immunodéficience ou un traitement immunosuppresseur ?",
  }),
  "question.chronic_lung_disease": s({
    de: () => "Besteht eine chronische Lungenerkrankung?",
    fr: () => "Y a-t-il une maladie pulmonaire chronique ?",
  }),
  "question.has_vaccination_record": s({
    de: () => "Liegt ein Impfausweis oder eine andere Impfdokumentation vor?",
    fr: () => "Y a-t-il un carnet de vaccination ou un autre document de vaccination ?",
  }),
  "question.why_changes_answer_for": s<{ vaccines: string }>({
    de: (p) => `Ändert die Antwort für: ${vaccineList(p.vaccines, "de")}.`,
    fr: (p) => `Change la réponse pour : ${vaccineList(p.vaccines, "fr")}.`,
  }),

  // ── Coadministration ──
  "coadmin.same_day_different_sites": s<{ vaccines: string }>({
    de: (p) =>
      `${vaccineList(p.vaccines, "de")}: gleichzeitige Verabreichung möglich, an unterschiedlichen Körperstellen.`,
    fr: (p) =>
      `${vaccineList(p.vaccines, "fr")} : administration le même jour possible, à des sites d'injection différents.`,
  }),

  // ── Refusals ──
  "refusal.brand_choice": s({
    de: () =>
      "Dieses Hilfsmittel empfiehlt keine Marke und kein Produkt. Es nennt nur die Impfstoffart gemäss den offiziellen Dokumenten.",
    fr: () =>
      "Cet outil ne recommande aucune marque ni aucun produit. Il indique seulement le type de vaccin selon les documents officiels.",
  }),
  "refusal.diagnosis": s({
    de: () =>
      "Dieses Hilfsmittel stellt keine Diagnose. Es gibt allgemeine Informationen zu Impfungen; bei medizinischen Fragen an eine Ärztin oder einen Arzt verweisen.",
    fr: () =>
      "Cet outil ne pose pas de diagnostic. Il donne des informations générales sur les vaccinations ; pour une question médicale, adresser à un médecin.",
  }),
  "refusal.out_of_scope_vaccine": s<{ raw: string }>({
    de: (p) =>
      `Ich weiss es nicht: «${p.raw}» gehört nicht zu den acht Impfungen dieses Hilfsmittels.`,
    fr: (p) =>
      `Je ne sais pas : « ${p.raw} » ne fait pas partie des huit vaccinations de cet outil.`,
  }),

  // ── General warnings ──
  "warning.okp_pharmacy_rules_from": s<{ date: string }>({
    de: (p) =>
      `Die OKP-Regeln für Impfungen in der Apotheke gelten ab ${formatDate(p.date)}. Die Übernahme ist für dieses Datum berechnet.`,
    fr: (p) =>
      `Les règles de l'assurance de base pour la vaccination en pharmacie s'appliquent dès le ${formatDate(p.date)}. La prise en charge est calculée pour cette date.`,
  }),

  // ── Booklet review issues ──
  "booklet.ambiguous_date": s<{ a: string; b: string }>({
    de: (p) =>
      `Datum nicht eindeutig: ${formatDate(p.a)} oder ${formatDate(p.b)}. Bitte bestätigen.`,
    fr: (p) => `Date ambiguë : ${formatDate(p.a)} ou ${formatDate(p.b)}. À confirmer.`,
  }),
  "booklet.misplaced_section": s<{ vaccine: string }>({
    de: (p) =>
      `Eintrag in einem anderen Abschnitt des Impfausweises gefunden, gelesen als ${vaccineName(p.vaccine, "de")}. Bitte bestätigen.`,
    fr: (p) =>
      `Inscription trouvée dans une autre section du carnet, lue comme ${vaccineName(p.vaccine, "fr")}. À confirmer.`,
  }),
  "booklet.copied_or_reported_entry": s({
    de: () =>
      "Übertragener oder nicht gestempelter Eintrag: gilt nicht als dokumentierte Dosis, bis er bestätigt ist.",
    fr: () =>
      "Inscription recopiée ou sans tampon : ne compte pas comme dose documentée tant qu'elle n'est pas confirmée.",
  }),

  // ── Rule descriptions ("How it works") ──
  "rule.booster_every_n_years": s<{ bands: string; years: number | null }>({
    de: (p) => {
      const bands = parseBands(p.bands);
      if (bands.length === 0) {
        return p.years === null
          ? "Auffrischimpfung in festen Abständen."
          : `Auffrischimpfung alle ${yearsDe(p.years)}.`;
      }
      const parts = bands.map((b) =>
        b.to === null
          ? `ab ${b.from} Jahren alle ${yearsDe(b.years)}`
          : `im Alter von ${b.from}–${b.to} Jahren alle ${yearsDe(b.years)}`,
      );
      return `Auffrischimpfung je nach Alter bei der letzten Dosis: ${parts.join("; ")}.`;
    },
    fr: (p) => {
      const bands = parseBands(p.bands);
      if (bands.length === 0) {
        return p.years === null
          ? "Rappel à intervalles fixes."
          : `Rappel tous les ${yearsFr(p.years)}.`;
      }
      const parts = bands.map((b) =>
        b.to === null
          ? `dès ${b.from} ans, tous les ${yearsFr(b.years)}`
          : `entre ${b.from} et ${b.to} ans, tous les ${yearsFr(b.years)}`,
      );
      return `Rappel selon l'âge lors de la dernière dose : ${parts.join(" ; ")}.`;
    },
  }),
  "rule.interval": s<{ months: number | null }>({
    de: (p) =>
      p.months === null
        ? "Mindestabstand seit dem letzten Ereignis."
        : `Mindestabstand von ${monthsDeDative(p.months)} seit der letzten Dosis oder bestätigten Infektion.`,
    fr: (p) =>
      p.months === null
        ? "Intervalle minimal depuis le dernier événement."
        : `Intervalle minimal de ${monthsFr(p.months)} depuis la dernière dose ou une infection confirmée.`,
  }),
  "rule.insurance_coverage": s<{ setting: string; slCheck: boolean }>({
    de: (p) => {
      const base =
        p.setting === "not_covered"
          ? "Keine OKP-Übernahme für diese Indikation."
          : p.setting === "medical_order_only"
            ? "OKP-Übernahme nur auf ärztliche Anordnung."
            : "OKP-Indikation, in der Apotheke ohne ärztliche Anordnung möglich.";
      return p.slCheck ? `${base} Limitierungen der Spezialitätenliste beachten.` : base;
    },
    fr: (p) => {
      const base =
        p.setting === "not_covered"
          ? "Pas de prise en charge par l'assurance de base pour cette indication."
          : p.setting === "medical_order_only"
            ? "Prise en charge par l'assurance de base seulement sur ordonnance médicale."
            : "Indication prise en charge par l'assurance de base, possible en pharmacie sans ordonnance médicale.";
      return p.slCheck ? `${base} Tenir compte des limitations de la liste des spécialités.` : base;
    },
  }),
  "rule.coadministration": s<{ sameDay: boolean; differentSites: boolean }>({
    de: (p) =>
      p.sameDay
        ? `Gleichzeitige Verabreichung verschiedener Impfstoffe möglich${p.differentSites ? ", an verschiedenen Stellen" : ""}.`
        : "Keine gleichzeitige Verabreichung: Abstand einhalten.",
    fr: (p) =>
      p.sameDay
        ? `Administration simultanée de vaccins différents possible${p.differentSites ? ", à des sites différents" : ""}.`
        : "Pas d'administration simultanée : respecter un intervalle.",
  }),
  "rule.generic": s<{ id: string; type: string }>({
    de: (p) => `Regel ${p.id} (Typ ${p.type}): siehe zitierte Passage.`,
    fr: (p) => `Règle ${p.id} (type ${p.type}) : voir le passage cité.`,
  }),
};

// ───────────────────────────── Typed access ─────────────────────────────

/** Every template key that exists. */
export type AnswerKey = keyof typeof sentences;

/** Parameters of one sentence. */
export type ParamsOf<K extends AnswerKey> = Parameters<(typeof sentences)[K]["de"]>[0];

/** Builds a `TemplateRef` with the key and its parameters checked at compile time. */
export function ref<K extends AnswerKey>(key: K, params: ParamsOf<K>): TemplateRef {
  return { key, params };
}

/** True when `key` is a known template key. */
export function hasTemplate(key: string): key is AnswerKey {
  return Object.prototype.hasOwnProperty.call(sentences, key);
}

let strictTemplates = false;

/**
 * Strict mode: an unknown key throws instead of rendering the fallback sentence.
 * Turned on by the test setup (src/test/setup.ts). Production keeps it off so that a missing
 * template shows "information missing" instead of breaking the screen.
 */
export function setStrictTemplates(strict: boolean): void {
  strictTemplates = strict;
}

/** Renders one template sentence. EN and IT fall back to German when a sentence has no translation. */
export function render(templateRef: TemplateRef, lang: Lang): string {
  if (!hasTemplate(templateRef.key)) {
    if (strictTemplates) throw new Error(`Unknown template key: "${templateRef.key}"`);
    const fallback = sentences["fallback.information_missing"];
    return (lang === "fr" ? fallback.fr : fallback.de)({});
  }
  const sentence = sentences[templateRef.key] as Sentence<never>;
  const write = sentence[lang] ?? sentence.de;
  return write(templateRef.params as never);
}
