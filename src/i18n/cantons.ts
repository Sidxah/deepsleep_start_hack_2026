/**
 * cantons.ts: the 26 canton names in German and French, with the French article ("canton de Vaud",
 * "canton du Valais", "canton des Grisons"). Used by the answer templates (src/i18n/answers.ts).
 *
 * Names are the usual German and French names of the cantons; they are NOT taken from a document of
 * the data pack (the cantonal table is in English). To be checked by C before the pitch.
 * Pure module: no network call and no environment access.
 */
import type { CantonCode, MandatoryLang } from "@/lib/contracts";

export interface CantonName {
  /** German name, used after "Kanton": "Kanton Neuenburg". */
  de: string;
  /** French name with its preposition, used after "canton": "canton de Neuchâtel". */
  fr: string;
}

export const cantonNames: Record<CantonCode, CantonName> = {
  AG: { de: "Aargau", fr: "d'Argovie" },
  AI: { de: "Appenzell Innerrhoden", fr: "d'Appenzell Rhodes-Intérieures" },
  AR: { de: "Appenzell Ausserrhoden", fr: "d'Appenzell Rhodes-Extérieures" },
  BE: { de: "Bern", fr: "de Berne" },
  BL: { de: "Basel-Landschaft", fr: "de Bâle-Campagne" },
  BS: { de: "Basel-Stadt", fr: "de Bâle-Ville" },
  FR: { de: "Freiburg", fr: "de Fribourg" },
  GE: { de: "Genf", fr: "de Genève" },
  GL: { de: "Glarus", fr: "de Glaris" },
  GR: { de: "Graubünden", fr: "des Grisons" },
  JU: { de: "Jura", fr: "du Jura" },
  LU: { de: "Luzern", fr: "de Lucerne" },
  NE: { de: "Neuenburg", fr: "de Neuchâtel" },
  NW: { de: "Nidwalden", fr: "de Nidwald" },
  OW: { de: "Obwalden", fr: "d'Obwald" },
  SG: { de: "St. Gallen", fr: "de Saint-Gall" },
  SH: { de: "Schaffhausen", fr: "de Schaffhouse" },
  SO: { de: "Solothurn", fr: "de Soleure" },
  SZ: { de: "Schwyz", fr: "de Schwytz" },
  TG: { de: "Thurgau", fr: "de Thurgovie" },
  TI: { de: "Tessin", fr: "du Tessin" },
  UR: { de: "Uri", fr: "d'Uri" },
  VD: { de: "Waadt", fr: "de Vaud" },
  VS: { de: "Wallis", fr: "du Valais" },
  ZG: { de: "Zug", fr: "de Zoug" },
  ZH: { de: "Zürich", fr: "de Zurich" },
};

function isCantonCode(code: string): code is CantonCode {
  return Object.prototype.hasOwnProperty.call(cantonNames, code);
}

/** "NE" -> "Kanton Neuenburg (NE)" / "canton de Neuchâtel (NE)". An unknown code is returned as is. */
export function cantonLabel(code: string, lang: MandatoryLang): string {
  if (!isCantonCode(code)) return code;
  const name = cantonNames[code];
  return lang === "fr" ? `canton ${name.fr} (${code})` : `Kanton ${name.de} (${code})`;
}
