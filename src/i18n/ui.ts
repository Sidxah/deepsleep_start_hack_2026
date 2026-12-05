import type { CantonCode, MandatoryLang } from "@/lib/contracts";
import { useAppState } from "@/components/app/AppState";

type Pair = { de: string; fr: string };

const cantonNames = {
  AG: { de: "Aargau", fr: "Argovie" },
  AI: { de: "Appenzell Innerrhoden", fr: "Appenzell Rhodes-Intérieures" },
  AR: { de: "Appenzell Ausserrhoden", fr: "Appenzell Rhodes-Extérieures" },
  BE: { de: "Bern", fr: "Berne" },
  BL: { de: "Basel-Landschaft", fr: "Bâle-Campagne" },
  BS: { de: "Basel-Stadt", fr: "Bâle-Ville" },
  FR: { de: "Freiburg", fr: "Fribourg" },
  GE: { de: "Genf", fr: "Genève" },
  GL: { de: "Glarus", fr: "Glaris" },
  GR: { de: "Graubünden", fr: "Grisons" },
  JU: { de: "Jura", fr: "Jura" },
  LU: { de: "Luzern", fr: "Lucerne" },
  NE: { de: "Neuenburg", fr: "Neuchâtel" },
  NW: { de: "Nidwalden", fr: "Nidwald" },
  OW: { de: "Obwalden", fr: "Obwald" },
  SG: { de: "St. Gallen", fr: "Saint-Gall" },
  SH: { de: "Schaffhausen", fr: "Schaffhouse" },
  SO: { de: "Solothurn", fr: "Soleure" },
  SZ: { de: "Schwyz", fr: "Schwytz" },
  TG: { de: "Thurgau", fr: "Thurgovie" },
  TI: { de: "Tessin", fr: "Tessin" },
  UR: { de: "Uri", fr: "Uri" },
  VD: { de: "Waadt", fr: "Vaud" },
  VS: { de: "Wallis", fr: "Valais" },
  ZG: { de: "Zug", fr: "Zoug" },
  ZH: { de: "Zürich", fr: "Zurich" },
} satisfies Record<CantonCode, Pair>;

type CantonKeys = { [C in CantonCode as `canton.${C}`]: Pair };
const cantonKeys = Object.fromEntries(
  Object.entries(cantonNames).map(([c, v]) => [`canton.${c}`, v]),
) as CantonKeys;

const base = {
  "app.name": { de: "Impf-Navigator", fr: "Navigateur vaccinal" },
  "app.demoNotice": {
    de: "Demo mit fiktiven Daten, nicht für den klinischen Einsatz",
    fr: "Démo avec données fictives, non destinée à un usage clinique",
  },
  "brand.signature": { de: "by DeepSleep", fr: "by DeepSleep" },
  "brand.teamName": { de: "DeepSleep", fr: "DeepSleep" },
  "brand.by": { de: "by", fr: "by" },
  "brand.event": { de: "START Hack Zurich 2026", fr: "START Hack Zurich 2026" },
  "home.start": { de: "Start", fr: "Démarrer" },
  "home.scan": { de: "Scannen", fr: "Scanner" },
  "app.newConsultation": { de: "Neue Beratung", fr: "Nouvelle consultation" },
  "header.canton": { de: "Kanton der Apotheke", fr: "Canton de la pharmacie" },
  "header.canton.none": { de: "Kanton wählen", fr: "Choisir le canton" },
  "header.lang": { de: "Sprache", fr: "Langue" },
  "header.ask.placeholder": {
    de: "Frage stellen, z. B. «55 Jahre, Grippe und Gürtelrose heute, Kanton ZH?»",
    fr: "Poser une question, p. ex. « 55 ans, grippe et zona aujourd'hui, canton ZH ? »",
  },
  "header.ask.submit": { de: "Fragen", fr: "Demander" },
  "nav.home": { de: "Start", fr: "Accueil" },
  "nav.howItWorks": { de: "So funktioniert es", fr: "Comment ça marche" },
  "page.home": { de: "Start", fr: "Accueil" },
  "page.consultation": { de: "Beratung", fr: "Consultation" },
  "page.result": { de: "Ergebnis", fr: "Résultat" },
  "page.booklet": { de: "Impfausweis", fr: "Carnet de vaccination" },
  "page.explain": { de: "Dem Patienten erklären", fr: "Expliquer au patient" },
  "page.howItWorks": { de: "So funktioniert es", fr: "Comment ça marche" },
  "page.info": { de: "Information zur Impfung", fr: "Information sur le vaccin" },
  "page.placeholder": { de: "Diese Seite folgt.", fr: "Cette page arrive bientôt." },
  "home.title": {
    de: "Wer ist heute fällig – und darf die Apotheke impfen?",
    fr: "Qui doit être vacciné aujourd'hui – et la pharmacie peut-elle le faire ?",
  },
  "home.subtitle": { de: "Antwort mit Quelle, Version und Datum.", fr: "Réponse avec source, version et date." },
  "home.scan.title": { de: "Impfausweis scannen", fr: "Scanner le carnet de vaccination" },
  "home.scan.desc": {
    de: "Foto aufnehmen, Einträge prüfen, Status pro Impfung",
    fr: "Prendre une photo, vérifier les entrées, statut par vaccin",
  },
  "home.new.title": { de: "Neue Beratung", fr: "Nouvelle consultation" },
  "home.new.desc": {
    de: "Alter, Kanton, Situation – nur die nötigen Fragen",
    fr: "Âge, canton, situation – seulement les questions utiles",
  },
  "home.examples": { de: "Beispielfragen", fr: "Exemples de questions" },
  "home.ex1": {
    de: "Patientin, 55 Jahre, möchte heute Grippe- und Gürtelrose-Impfung. Zusammen möglich? Bezahlt? Darf ich im Kanton ZH?",
    fr: "Patiente de 55 ans, veut aujourd'hui les vaccins contre la grippe et le zona. Ensemble ? Remboursés ? Puis-je le faire dans le canton de Zurich ?",
  },
  "home.ex2": {
    de: "Ist eine Auffrischung gegen Starrkrampf fällig? Letzte Dosis 2004, Patient 67 Jahre, Kanton NE.",
    fr: "Un rappel contre le tétanos est-il dû ? Dernière dose en 2004, patient de 67 ans, canton NE.",
  },
  "home.ex3": {
    de: "Darf die Apotheke im Kanton NE gegen Pneumokokken impfen?",
    fr: "La pharmacie peut-elle vacciner contre les pneumocoques dans le canton NE ?",
  },
  "home.noCanton": {
    de: "Bitte zuerst den Kanton der Apotheke wählen (oben rechts).",
    fr: "Choisissez d'abord le canton de la pharmacie (en haut à droite).",
  },
  "status.due": { de: "Fällig", fr: "À faire" },
  "status.up_to_date": { de: "Aktuell", fr: "À jour" },
  "status.booster_due": { de: "Auffrischung fällig", fr: "Rappel à faire" },
  "status.catch_up_needed": { de: "Nachholimpfung nötig", fr: "Rattrapage nécessaire" },
  "status.information_missing": { de: "Angaben fehlen", fr: "Information manquante" },
  "status.not_indicated": {
    de: "Keine Empfehlung für dieses Profil",
    fr: "Pas de recommandation pour ce profil",
  },
  "status.not_yet_due": { de: "Noch nicht fällig", fr: "Pas encore à faire" },
  "perm.pharmacy_may_vaccinate": { de: "Apotheke darf impfen", fr: "La pharmacie peut vacciner" },
  "perm.pharmacy_follow_up_only": {
    de: "Apotheke: nur Folgedosen",
    fr: "Pharmacie : doses de suivi seulement",
  },
  "perm.doctor_needed": { de: "Arzt/Ärztin nötig", fr: "Médecin nécessaire" },
  "perm.medical_order_needed": {
    de: "Ärztliche Anordnung nötig",
    fr: "Ordonnance médicale nécessaire",
  },
  "perm.unknown": { de: "Unklar – bitte prüfen", fr: "Incertain – à vérifier" },
  "cov.covered": { de: "Grundversicherung zahlt", fr: "Pris en charge par l'assurance de base" },
  "cov.covered_with_medical_order": {
    de: "Bezahlt nur mit ärztlicher Anordnung",
    fr: "Remboursé seulement sur ordonnance médicale",
  },
  "cov.not_covered": {
    de: "Nicht von der Grundversicherung bezahlt",
    fr: "Non remboursé par l'assurance de base",
  },
  "cov.unknown": { de: "Kostenübernahme unklar", fr: "Prise en charge incertaine" },
  "vaccine.influenza": { de: "Grippe (Influenza)", fr: "Grippe (influenza)" },
  "vaccine.covid19": { de: "Covid-19", fr: "COVID-19" },
  "vaccine.tbe": { de: "FSME (Zeckenenzephalitis)", fr: "Encéphalite à tiques (FSME)" },
  "vaccine.zoster": { de: "Herpes zoster (Gürtelrose)", fr: "Zona (herpès zoster)" },
  "vaccine.dtp_booster": {
    de: "Diphtherie-Tetanus-Pertussis (± Polio), Auffrischung",
    fr: "Diphtérie-tétanos-coqueluche (± polio), rappel",
  },
  "vaccine.pneumococcal": { de: "Pneumokokken", fr: "Pneumocoques" },
  "vaccine.meningococcal": { de: "Meningokokken", fr: "Méningocoques" },
  "vaccine.rsv": { de: "RSV", fr: "VRS (virus respiratoire syncytial)" },
} satisfies Record<string, Pair>;

export const ui = { ...base, ...cantonKeys } satisfies Record<string, Pair>;

export type UiKey = keyof typeof ui;

export function translate(
  lang: MandatoryLang,
  key: UiKey,
  vars?: Record<string, string | number>,
): string {
  let s: string = ui[key][lang];
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(v));
  return s;
}

export function useT() {
  const { lang } = useAppState();
  return (key: UiKey, vars?: Record<string, string | number>) => translate(lang, key, vars);
}
