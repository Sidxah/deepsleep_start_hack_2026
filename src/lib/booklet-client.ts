/**
 * booklet-client.ts: the browser side of the booklet reader. One POST to /api/booklet per photo (the
 * server reads one page per call), at most four in parallel, then the pages are merged and interpreted
 * by src/engine/booklet-interpret.ts. A failed page is an "information missing" reading, never a mock.
 * Photos are sent to the server only; nothing is stored or logged here.
 */
import type { BookletReading, BookletReview, BrandMapping, IsoDate, LlmCallMeta, ReadBookletRequest } from "@/lib/contracts";
import { interpretReading, mergeReadings, unavailableReading } from "@/engine/booklet-interpret";

export const BOOKLET_ROUTE = "/api/booklet";
const PARALLEL_PAGES = 4;
/** The server answers each photo within its 20 s deadline (src/server/booklet-read.ts); 5 s more for the upload. */
const PHOTO_MS = 25_000;
const TIMEOUT_MS = PHOTO_MS;

/** How long the screen may wait for a whole booklet: photos go in batches of PARALLEL_PAGES, plus a margin. */
export function bookletReadBudgetMs(photoCount: number): number {
  return Math.ceil(Math.max(photoCount, 1) / PARALLEL_PAGES) * PHOTO_MS + 5_000;
}

type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

function mimeOf(file: File): "image/jpeg" | "image/png" | null {
  if (file.type === "image/jpeg" || file.type === "image/png") return file.type;
  return null;
}

function readBytes(file: File): Promise<ArrayBuffer> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as ArrayBuffer);
    reader.onerror = () => reject(reader.error);
    reader.readAsArrayBuffer(file);
  });
}

async function base64Of(file: File): Promise<string> {
  const bytes = new Uint8Array(await readBytes(file));
  let binary = "";
  const CHUNK = 0x8000;
  for (let i = 0; i < bytes.length; i += CHUNK) {
    binary += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
  }
  return btoa(binary);
}

async function readOnePhoto(file: File, fetchImpl: FetchLike): Promise<BookletReading> {
  const mimeType = mimeOf(file);
  if (mimeType === null) return unavailableReading([file.name], null);

  const body: ReadBookletRequest = { images: [{ name: file.name, mimeType, dataBase64: await base64Of(file) }] };
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetchImpl(BOOKLET_ROUTE, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (!response.ok) return unavailableReading([file.name], "http_error");
    try {
      return (await response.json()) as BookletReading;
    } catch {
      return unavailableReading([file.name], "invalid_json");
    }
  } catch (error) {
    const timedOut = error instanceof DOMException && error.name === "AbortError";
    const reason: LlmCallMeta["error"] = timedOut ? "timeout" : "http_error";
    return unavailableReading([file.name], reason, timedOut ? "timeout" : "error");
  } finally {
    clearTimeout(timer);
  }
}

/** Reads every photo of one booklet and returns the review the screen works on. */
export async function readBookletViaServer(
  files: File[],
  today: IsoDate,
  fetchImpl: FetchLike = fetch,
  brands: BrandMapping[] = [],
): Promise<BookletReview> {
  if (files.length === 0) return interpretReading(unavailableReading([], null), today, brands);
  const readings: BookletReading[] = [];
  for (let start = 0; start < files.length; start += PARALLEL_PAGES) {
    const batch = files.slice(start, start + PARALLEL_PAGES);
    readings.push(...(await Promise.all(batch.map((file) => readOnePhoto(file, fetchImpl)))));
  }
  return interpretReading(mergeReadings(readings), today, brands);
}
