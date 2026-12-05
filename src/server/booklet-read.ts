/**
 * booklet-read.ts: reads ONE photo (booklet spread or card side) with the vision model and maps the
 * transcription to BookletReading. Shared by the server function (booklet.ts) and the bench
 * (eval/booklets.ts), so what is measured is what ships. Warnings are derived here from the fields
 * ([?], confidence "low", alternative readings), never written by the model (D20). Nothing is logged.
 */
import type {
  BookletFieldWarning,
  BookletHeaderWarning,
  BookletLine,
  BookletReading,
  BookletSectionType,
  LlmCallMeta,
} from "@/lib/contracts";
import { callNebiusJson, type TokenUsage } from "./llm";
import { BOOKLET_SYSTEM_PROMPT, BOOKLET_USER_TEXT } from "./booklet-prompt";
import { bookletPageSchema, type BookletPageAnswer, type BookletPageLine } from "./booklet-schema";

export interface BookletImage {
  name: string;
  mimeType: "image/jpeg" | "image/png";
  dataBase64: string;
}

export interface ReadOptions {
  model?: string;
  extraBody?: Record<string, unknown>;
  imageIndex?: number;
}

const UNREADABLE = "[?]";

// Printed headings in DE / FR / IT; first match wins ("basic" before the antigen words of its subtitle).
const SECTION_PATTERNS: [BookletSectionType, RegExp][] = [
  ["basic", /basis|de base|di base/i],
  ["tbe", /fsme|zecken|tiques|zecche|\btbe\b/i],
  ["mmr", /masern|mumps|röteln|rougeole|oreillons|rubéole|morbillo|orecchioni|rosolia|\bmmr\b|\bror\b/i],
  ["influenza", /grippe|influenza/i],
  ["dtp_polio", /diphth|dipht|difter|tetan|pertus|coquel|pertos|polio/i],
  ["other", /andere|autres|altre/i],
];

export function sectionTypeOf(heading: string | null): BookletSectionType {
  if (!heading) return "unknown";
  return SECTION_PATTERNS.find(([, pattern]) => pattern.test(heading))?.[0] ?? "unknown";
}

const has = (value: string | null | undefined) => Boolean(value?.includes(UNREADABLE));

export function fieldWarningsOf(line: BookletLine): BookletFieldWarning[] {
  const warnings: BookletFieldWarning[] = [];
  const add = (field: BookletFieldWarning["field"], reason: BookletFieldWarning["reason"]) =>
    warnings.push({ field, reason });
  if (has(line.dateRaw) || line.dateReadingsRaw.some(has)) add("date", "unreadable_chars");
  if (line.confidence.date === "low") add("date", "low_confidence");
  if (line.dateReadingsRaw.some((reading) => reading !== line.dateRaw)) add("date", "multiple_readings");
  if (has(line.productRaw) || has(line.label?.brandRaw)) add("product", "unreadable_chars");
  if (line.confidence.product === "low") add("product", "low_confidence");
  if (has(line.lotRaw) || has(line.label?.lotRaw)) add("lot", "unreadable_chars");
  if (line.confidence.lot === "low") add("lot", "low_confidence");
  if (has(line.doseNoteRaw)) add("doseNote", "unreadable_chars");
  return warnings;
}

function toLine(raw: BookletPageLine, index: number, imageIndex: number): BookletLine {
  // A missing date or product is never "high": lowering the confidence keeps the warnings derived from the fields.
  const confidence = {
    ...raw.confidence,
    date: raw.dateRaw === null ? ("low" as const) : raw.confidence.date,
    product: raw.productRaw === null ? ("low" as const) : raw.confidence.product,
  };
  const line: BookletLine = {
    id: `p${imageIndex + 1}-${index + 1}`,
    imageIndex,
    pageNumber: raw.pageNumber,
    sectionHeadingRaw: raw.sectionHeadingRaw,
    sectionType: sectionTypeOf(raw.sectionHeadingRaw),
    rowIndex: raw.rowIndex,
    bbox: null,
    dateRaw: raw.dateRaw,
    dateReadingsRaw: raw.dateReadingsRaw,
    productRaw: raw.productRaw,
    entrySource: raw.entrySource,
    label: raw.label,
    lotRaw: raw.lotRaw ?? raw.label?.lotRaw ?? null,
    doseNoteRaw: raw.doseNoteRaw,
    markedColumnsRaw: raw.markedColumnsRaw,
    stampPresent: raw.stampPresent,
    signaturePresent: raw.signaturePresent,
    struckThrough: raw.struckThrough,
    flags: raw.flags,
    confidence,
    fieldWarnings: [],
    unclearNotes: raw.unclearNotes,
  };
  return { ...line, fieldWarnings: fieldWarningsOf(line) };
}

function headerWarningsOf(answer: BookletPageAnswer): BookletHeaderWarning[] {
  const warnings: BookletHeaderWarning[] = [];
  for (const [field, value, confidence] of [
    ["birthDate", answer.header.birthDateRaw, answer.headerConfidence.birthDate],
    ["postcode", answer.header.postcodeRaw, answer.headerConfidence.postcode],
  ] as const) {
    if (has(value)) warnings.push({ field, reason: "unreadable_chars" });
    if (value !== null && confidence === "low") warnings.push({ field, reason: "low_confidence" });
  }
  return warnings;
}

const EMPTY_HEADER: BookletReading["header"] = {
  nameRaw: null,
  addressRaw: null,
  birthDateRaw: null,
  sexRaw: null,
  postcodeRaw: null,
  allergiesRaw: null,
  remarksRaw: null,
};

export function toBookletReading(answer: BookletPageAnswer, image: string, meta: LlmCallMeta, imageIndex = 0): BookletReading {
  const lines = answer.lines.map((raw, index) => toLine(raw, index, imageIndex));
  const sectionsSeen = answer.sections.map((section) => ({
    pageNumber: section.pageNumber,
    sectionType: sectionTypeOf(section.headingRaw),
    rows: section.rows,
  }));
  const withLines = new Set(lines.map((line) => line.sectionType));
  const sectionsEmpty = [
    ...new Set(sectionsSeen.filter((s) => s.rows === 0 && !withLines.has(s.sectionType)).map((s) => s.sectionType)),
  ];
  return {
    bookletId: image,
    status: answer.coverage === "partial" ? "partial" : "ok",
    images: [image],
    formLanguage: answer.formLanguage,
    header: answer.header,
    headerWarnings: headerWarningsOf(answer),
    cantonInferred: null, // postcode -> canton is decided in the browser (T07)
    sectionsSeen,
    sectionsEmpty,
    sectionsNotPhotographed: [], // only known once every photo of the booklet is read (client)
    lines,
    model: meta,
  };
}

export function fallbackReading(image: string, meta: LlmCallMeta): BookletReading {
  return {
    bookletId: image,
    status: meta.error === "timeout" ? "timeout" : "error",
    images: [image],
    formLanguage: "unknown",
    header: EMPTY_HEADER,
    headerWarnings: [],
    cantonInferred: null,
    sectionsSeen: [],
    sectionsEmpty: [],
    sectionsNotPhotographed: [],
    lines: [],
    model: meta,
  };
}

export async function readBookletImage(
  image: BookletImage,
  options: ReadOptions = {},
): Promise<{ reading: BookletReading; usage: TokenUsage | null }> {
  const result = await callNebiusJson({
    system: BOOKLET_SYSTEM_PROMPT,
    content: [
      { type: "text", text: BOOKLET_USER_TEXT },
      { type: "image_url", image_url: { url: `data:${image.mimeType};base64,${image.dataBase64}` } },
    ],
    schema: bookletPageSchema,
    maxTokens: 12_000,
    model: options.model,
    extraBody: options.extraBody,
  });
  const reading = result.ok
    ? toBookletReading(result.data, image.name, result.meta, options.imageIndex ?? 0)
    : fallbackReading(image.name, result.meta);
  return { reading, usage: result.usage };
}
