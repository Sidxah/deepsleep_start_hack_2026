import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { callNebiusJson } from "./llm";

const schema = z.object({ value: z.number() }).strict();
const PROMPT = "SECRET-PROMPT-TEXT";
const request = { system: "sys", content: [{ type: "text" as const, text: PROMPT }], schema };

const answer = (content: string) =>
  new Response(JSON.stringify({ choices: [{ message: { content } }] }), { status: 200 });
const timeout = () => Promise.reject(new DOMException("The operation timed out.", "TimeoutError"));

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
  vi.restoreAllMocks();
});

describe("callNebiusJson", () => {
  it("times out twice and falls back", async () => {
    fetchMock.mockImplementation(timeout);
    const result = await callNebiusJson(request);
    expect(result.ok).toBe(false);
    expect(result.meta).toMatchObject({ error: "timeout", fallbackUsed: true, retries: 1, provider: "nebius" });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("repairs one invalid JSON answer", async () => {
    fetchMock.mockResolvedValueOnce(answer("not json")).mockResolvedValueOnce(answer('{"value": 3}'));
    const result = await callNebiusJson(request);
    expect(result).toMatchObject({ ok: true, data: { value: 3 }, meta: { retries: 1, fallbackUsed: false, error: null } });
    const repairBody = JSON.parse(fetchMock.mock.calls[1]![1].body as string);
    expect(repairBody.messages.at(-1).role).toBe("user");
  });

  it("falls back after two invalid answers (bad JSON, then wrong shape)", async () => {
    fetchMock.mockResolvedValueOnce(answer("not json")).mockResolvedValueOnce(answer('{"value": "x"}'));
    const result = await callNebiusJson(request);
    expect(result.ok).toBe(false);
    expect(result.meta).toMatchObject({ error: "invalid_json", fallbackUsed: true, retries: 1 });
  });

  it("accepts a fenced JSON answer", async () => {
    fetchMock.mockResolvedValueOnce(answer('```json\n{"value": 1}\n```'));
    expect(await callNebiusJson(request)).toMatchObject({ ok: true, data: { value: 1 }, meta: { retries: 0 } });
  });

  it("retries once after a 5xx, never after a 400", async () => {
    fetchMock.mockResolvedValueOnce(new Response("busy", { status: 503 })).mockResolvedValueOnce(answer('{"value": 2}'));
    expect(await callNebiusJson(request)).toMatchObject({ ok: true, meta: { retries: 1 } });

    fetchMock.mockReset();
    fetchMock.mockResolvedValue(new Response("bad", { status: 400 }));
    const result = await callNebiusJson(request);
    expect(result.meta).toMatchObject({ error: "http_error", fallbackUsed: true, retries: 0 });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("makes no call without a key or a model", async () => {
    vi.stubEnv("NEBIUS_API_KEY", "");
    const result = await callNebiusJson(request);
    expect(result.meta).toMatchObject({ error: "http_error", fallbackUsed: true, model: null });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("never logs the request or the answer", async () => {
    const spies = (["log", "info", "warn", "error", "debug"] as const).map((name) =>
      vi.spyOn(console, name).mockImplementation(() => {}),
    );
    fetchMock.mockResolvedValueOnce(answer("not json")).mockImplementationOnce(timeout);
    await callNebiusJson(request);
    for (const spy of spies) expect(spy).not.toHaveBeenCalled();
  });
});
