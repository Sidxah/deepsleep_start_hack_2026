import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readBookletImage, sectionTypeOf } from "./booklet-read";

const image = { name: "page.jpg", mimeType: "image/jpeg" as const, dataBase64: "AAAA" };

const line = (over: Record<string, unknown> = {}) => ({
  sectionHeadingRaw: "Frühsommer-Meningoenzephalitis (FSME)",
  rowIndex: 0,
  dateRaw: "19/11.16",
  productRaw: "FSME Immun",
  entrySource: "handwritten",
  confidence: { date: "high", product: "high", lot: "n/a", overall: "high" },
  ...over,
});

const page = (over: Record<string, unknown> = {}) => ({
  formLanguage: "de",
  coverage: "complete",
  header: {
    nameRaw: null,
    addressRaw: null,
    birthDateRaw: "14.03.1992",
    sexRaw: null,
    postcodeRaw: "80[?]3",
    allergiesRaw: null,
    remarksRaw: null,
  },
  headerConfidence: { birthDate: "high", postcode: "low" },
  sections: [
    { headingRaw: "Frühsommer-Meningoenzephalitis (FSME)", pageNumber: 4, rows: 1 },
    { headingRaw: "Grippe (Influenza)", pageNumber: 6, rows: 0 },
  ],
  lines: [line()],
  ...over,
});

const answer = (body: unknown) =>
  new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify(body) } }] }), { status: 200 });

let fetchMock: ReturnType<typeof vi.fn>;
beforeEach(() => {
  vi.stubEnv("NEBIUS_API_KEY", "test-key");
  vi.stubEnv("NEBIUS_MODEL", "test-model");
  fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("sectionTypeOf", () => {
  it.each([
    ["Diphtherie · Tetanus · Pertussis · Poliomyelitis", "dtp_polio"],
    ["Rougeole · Oreillons · Rubéole", "mmr"],
    ["Encefalite da zecche (FSME)", "tbe"],
    ["Grippe (Influenza)", "influenza"],
    ["Basisimpfungen (Stand 2019)", "basic"],
    ["Vaccinations de base", "basic"],
    ["Altre vaccinazioni", "other"],
    ["Reiseimpfungen", "unknown"],
    [null, "unknown"],
  ])("%s -> %s", (heading, type) => expect(sectionTypeOf(heading)).toBe(type));
});

describe("readBookletImage", () => {
  it("derives warnings from the fields, never from the model", async () => {
    fetchMock.mockResolvedValueOnce(
      answer(
        page({
          lines: [
            line({ dateReadingsRaw: ["19/11.16", "19/1.16"], confidence: { date: "low", product: "high", lot: "n/a", overall: "low" } }),
            line({ rowIndex: 1, dateRaw: null, productRaw: "Encepur", lotRaw: "3097[?]1D" }),
          ],
        }),
      ),
    );
    const { reading } = await readBookletImage(image);
    expect(reading.status).toBe("ok");
    expect(reading.lines[0]!.fieldWarnings).toEqual([
      { field: "date", reason: "low_confidence" },
      { field: "date", reason: "multiple_readings" },
    ]);
    // no date written -> confidence lowered, so the warning follows from the field
    expect(reading.lines[1]!.confidence.date).toBe("low");
    expect(reading.lines[1]!.fieldWarnings).toEqual([
      { field: "date", reason: "low_confidence" },
      { field: "lot", reason: "unreadable_chars" },
    ]);
    expect(reading.headerWarnings).toEqual([
      { field: "postcode", reason: "unreadable_chars" },
      { field: "postcode", reason: "low_confidence" },
    ]);
    expect(reading.sectionsEmpty).toEqual(["influenza"]);
    expect(reading.lines[0]!.sectionType).toBe("tbe");
  });

  it("keeps the label lot and a partial page honest", async () => {
    fetchMock.mockResolvedValueOnce(
      answer(
        page({
          coverage: "partial",
          lines: [line({ entrySource: "printed_label", label: { brandRaw: "Encepur N", descriptorRaw: null, lotRaw: "309741D", expRaw: "10.2021" } })],
        }),
      ),
    );
    const { reading } = await readBookletImage(image);
    expect(reading.status).toBe("partial");
    expect(reading.lines[0]!.lotRaw).toBe("309741D");
  });

  it("rejects an answer with an unknown key and falls back with no lines", async () => {
    fetchMock.mockImplementation(async () => answer(page({ diagnosis: "due" })));
    const { reading } = await readBookletImage(image);
    expect(reading).toMatchObject({ status: "error", lines: [], model: { fallbackUsed: true, error: "invalid_json" } });
    expect(fetchMock).toHaveBeenCalledTimes(2); // first answer + one repair
  });

  it("returns status timeout with no lines when the model does not answer", async () => {
    fetchMock.mockImplementation(() => Promise.reject(new DOMException("timed out", "TimeoutError")));
    const { reading } = await readBookletImage(image);
    expect(reading).toMatchObject({ status: "timeout", lines: [], header: { nameRaw: null, birthDateRaw: null } });
  });
});
