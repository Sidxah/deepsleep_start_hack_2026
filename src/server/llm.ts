/**
 * llm.ts: the one way the server calls Nebius Token Factory (OpenAI-compatible chat completions).
 * 20 s timeout per attempt, ONE extra attempt in total (retry after a timeout / 5xx / 429, or a
 * repair re-ask after invalid JSON), then a fallback: the caller shows "information missing".
 * Nothing is ever logged: no request, no answer, no key (D21).
 */
import type { z } from "zod";
import type { LlmCallMeta } from "@/lib/contracts";

const BASE_URL = "https://api.tokenfactory.nebius.com/v1";
const TIMEOUT_MS = 20_000;

export type NebiusContent = { type: "text"; text: string } | { type: "image_url"; image_url: { url: string } };

export interface NebiusJsonRequest<T> {
  system: string;
  content: NebiusContent[];
  schema: z.ZodType<T>; // the gate: an answer that does not parse is never returned
  jsonSchema?: Record<string, unknown>; // sent as response_format json_schema when given
  maxTokens?: number;
}

export type NebiusJsonResult<T> = { ok: true; data: T; meta: LlmCallMeta } | { ok: false; meta: LlmCallMeta };

type Message = { role: "system" | "user" | "assistant"; content: string | NebiusContent[] };
type Attempt =
  | { kind: "answer"; text: string }
  | { kind: "retryable"; error: "timeout" | "http_error" }
  | { kind: "fatal"; error: "http_error" };

async function post(key: string, body: unknown): Promise<Attempt> {
  try {
    const response = await fetch(`${BASE_URL}/chat/completions`, {
      method: "POST",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (response.status >= 500 || response.status === 429) return { kind: "retryable", error: "http_error" };
    if (!response.ok) return { kind: "fatal", error: "http_error" };
    const payload = (await response.json()) as { choices?: { message?: { content?: unknown } }[] };
    const text = payload.choices?.[0]?.message?.content;
    return { kind: "answer", text: typeof text === "string" ? text : "" };
  } catch (error) {
    const timedOut = error instanceof DOMException && (error.name === "TimeoutError" || error.name === "AbortError");
    return { kind: "retryable", error: timedOut ? "timeout" : "http_error" };
  }
}

function parse<T>(text: string, schema: z.ZodType<T>): { ok: true; data: T } | { ok: false; problem: string } {
  const unfenced = text.trim().replace(/^```(?:json)?\s*|\s*```$/g, "");
  let json: unknown;
  try {
    json = JSON.parse(unfenced);
  } catch {
    return { ok: false, problem: "The answer was not valid JSON." };
  }
  const checked = schema.safeParse(json);
  if (checked.success) return { ok: true, data: checked.data };
  const issues = checked.error.issues.slice(0, 5).map((issue) => `${issue.path.join(".") || "(root)"}: ${issue.message}`);
  return { ok: false, problem: `The JSON did not match the schema: ${issues.join("; ")}.` };
}

export async function callNebiusJson<T>(req: NebiusJsonRequest<T>): Promise<NebiusJsonResult<T>> {
  const key = process.env["NEBIUS_API_KEY"];
  const model = process.env["NEBIUS_MODEL"];
  const meta: LlmCallMeta = { provider: "nebius", model: model || null, latencyMs: null, retries: 0, fallbackUsed: false, error: null };
  if (!key || !model) return { ok: false, meta: { ...meta, model: null, fallbackUsed: true, error: "http_error" } };

  const started = Date.now();
  const messages: Message[] = [
    { role: "system", content: req.system },
    { role: "user", content: req.content },
  ];
  const responseFormat = req.jsonSchema
    ? { type: "json_schema", json_schema: { name: "answer", schema: req.jsonSchema, strict: true } }
    : { type: "json_object" };
  const send = () =>
    post(key, { model, messages, temperature: 0, max_tokens: req.maxTokens ?? 4096, response_format: responseFormat });
  const fail = (error: LlmCallMeta["error"]): NebiusJsonResult<T> => ({
    ok: false,
    meta: { ...meta, latencyMs: Date.now() - started, fallbackUsed: true, error },
  });

  let attempt = await send();
  if (attempt.kind === "fatal") return fail(attempt.error);
  if (attempt.kind === "retryable") {
    meta.retries = 1;
    attempt = await send();
    if (attempt.kind !== "answer") return fail(attempt.error);
  }

  let parsed = parse(attempt.text, req.schema);
  if (!parsed.ok && meta.retries === 0) {
    meta.retries = 1;
    messages.push(
      { role: "assistant", content: attempt.text },
      { role: "user", content: `${parsed.problem} Reply with the corrected JSON only.` },
    );
    const repair = await send();
    if (repair.kind !== "answer") return fail(repair.error);
    parsed = parse(repair.text, req.schema);
  }
  if (!parsed.ok) return fail("invalid_json");
  return { ok: true, data: parsed.data, meta: { ...meta, latencyMs: Date.now() - started } };
}
