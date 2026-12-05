# Trusted Vaccine Navigator: execution plan (Sat 5 Dec 2026)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.
> Each task below is also a GitHub issue with the same number (T05 = #5), assigned, labelled and in its milestone. Work from your issue; this file is the map. Read `CLAUDE.md` first. Until T01 lands, ignore its Lovable rules (Lovable is no longer used).

**Goal:** by **Sat 16:00 (Europe/Zurich)**, a version with a defined knowledge base: rules for the 8 vaccines expressed as tri-state functions, a real booklet reader (OCR) and the full `CASE.md` demo flow running without mock cards. Then (milestone 2) the agent that keeps the knowledge base up to date.

**Architecture:** decided Sat 09:20 (thread decision): keep the existing deterministic **TypeScript engine in the browser**; every rule is a function over the booklet reading + the pharmacist's inputs returning `-1` (undefined), `0` (false) or `1` (true). Python stays the **dev environment**: the offline pipeline/agent that builds `src/knowledge/knowledge.json` from the official sources, shows the developer the differences, and publishes only what a human approves (optional auto-approve mode, tagged "not reviewed"). The server only transcribes (booklet, Nebius vision), parses (question) and speaks (Part A text, ElevenLabs). No LLM writes a verdict.

**Tech Stack:** TanStack Start 1.168 (React 19, TS, Tailwind, shadcn), bun + vitest; Python 3 pipeline (pymupdf, openpyxl, pydantic, pytest); Nebius Token Factory (OpenAI-compatible, each teammate has a key); ElevenLabs. **No Lovable.** Hosting: local demo laptop; public deploy only if a URL is needed (T02, confirmed).

**Spec:** `CASE.md` (requirements, acceptance tests 1-12, demo flow), `docs/case/ARCHITECTURE.md`, `docs/case/FABLE_KICKOFF.md` (blocks B2-B7), `docs/case/LOVABLE_PROMPTS.md` (screen specs, prompts 7-8), `src/lib/contracts.ts` (types, source of truth).

## Team and lanes

| Owner | Scope | Tasks |
|---|---|---|
| **RayaneNasri** | rules agent, knowledge base, engine, facade, contracts, eval, update agent | T01, T02, T04, T08, T11-T26, T30-T33 |
| **WilenYaici** | OCR and data extraction: Nebius wrapper, booklet reader, booklet interpretation, question parser, booklet gold and model measurement | T05, T06, T07, T09, T27 |
| **Anis843** | front end: screens, states, read-aloud, How it works | T03, T10, T28, T29 |

Files owned by someone else (e.g. `src/lib/engine.ts`, owner RayaneNasri) may be edited only where the issue says so, with the owner as PR reviewer. Workflow: one branch per issue (`<login>/T<nn>-<slug>`), PR to `main` with `Closes #<issue>`, merge commit (no squash, no rebase, no force push).

## Global Constraints

Copied from `CLAUDE.md`; every task includes them.

- "No LLM writes a verdict or a justification." "Every answer sentence comes from `src/i18n` templates." Model down or invalid JSON → `fallbackUsed` → "information missing" + manual entry, never a guessed value.
- Engine (`src/engine/`): "no I/O, no `fetch`, no `process.env`, no `import.meta.env`, no hard-coded medical number". "Today" is a parameter; demo today = `2026-12-05`.
- Rules are tri-state functions (`-1` undefined, `0` false, `1` true); a card decided by an undefined rule is `information_missing` or asks a follow-up question, never a firm status. Each rule row keeps the citation that justifies it (shown on the card).
- Server code: `fetch` only, no `fs`, no `child_process`, no native modules. It "never receives the patient's age, canton or history".
- Secrets: "No keys in `VITE_*` / `NEXT_PUBLIC_*`, in client code, in logs or in chat. Do not read `.env*`." Names: `NEBIUS_API_KEY`, `NEBIUS_MODEL`, `ELEVENLABS_API_KEY`; values in your local `.env` only.
- Nebius base URL `https://api.tokenfactory.nebius.com/v1/`, model `$NEBIUS_MODEL`, "NOT DeepSeek-R1".
- ElevenLabs: "read aloud the patient explainer (Part A) in DE and FR, the reviewed text exactly"; "No conversational agent that decides."
- Data pack: "never copy a file from `docs/case/data/` anywhere else"; "`src/` imports only `src/knowledge/knowledge.json`"; "booklet images never in `public/` nor imported". No pack content in issues or PR comments.
- "Zero hard-coding on demo names, IDs or scenario titles." "No invented numbers or citations, anywhere."
- `src/lib/contracts.ts` changes only by RayaneNasri; `src/knowledge/schema.ts` mirrors it. UI imports only `src/lib/engine.ts`. "Never a silent fallback from a real verdict to a mock."
- DE + FR mandatory for every sentence; no "ß".
- Fresh docs: Context7 or the `researcher` subagent before writing SDK code. Non-trivial decision → new `D<n>` entry in `DECISIONS.md` (next free: D19; take the next free number at merge time).
- Verify before claiming done: `bun run test`, `bun run build`, and the issue's own commands. Say what you could not verify.

## Review Focus

Failure modes the spec implies that no existing test exercises. Each has a test in the task named.

1. **Knowledge chunk not loaded yet** (slow network): the first click calls `evaluateConsultation` before `knowledge.json` arrives and it throws "still loading". Expected: a loading state, then the real verdict; never a mock card or an error page. → T02 (manual check), T12 (test).
2. **Vision model invents a plausible value** for an unreadable field with high confidence. Expected: unreadable → `null` + `low`; any low-confidence or flagged line needs confirmation before evaluation. → T06 (prompt + zod), T07 (test), T27 (hallucination count).
3. **Unseen booklet with an unknown brand** (the jury brings one; `brandMappings` is empty). Expected: line kept, `antigens: []`, `needsPharmacistConfirmation: true`; never dropped, never guessed. → T07 (test).
4. **Vaccine with partial rules** (coverage rows exist, recommendation rows not yet approved), or a rule function returning `-1`. Expected: `information_missing` + where to check, never `up_to_date` or `pharmacy_may_vaccinate`. → T04, T12 (tests).
5. **French free text with Swiss forms** ("67 ans", "dès 65 ans", "Neuchâtel" / "NE" / "2000 Neuchâtel", "rappel tétanos", "zona"). Expected: same chips as the German question. → T09 (test).

---

## 1. Status on `main` at 5cd8813 (Sat 09:40)

Measured: `bun run test` = **174/174 pass** (14 files). `knowledge.json`: 208 permissions, 108 conflicts, 26 cantons, **0 rules, 0 patient explainers, 0 brand mappings**.

| Area | Done | Not done |
|---|---|---|
| Screens | `/`, `/consultation`, `/result`, `/booklet`, `/explain`, `/info/$vaccineId` on the facade, DE/FR, QR, A4 print | `/how-it-works` placeholder; polish and states; `ConflictBanner` shows raw ids and English labels; read-aloud is a toast placeholder; no real-browser tablet check |
| Contracts & facade | `contracts.ts`, zod mirror checked both ways, mock / hybrid / real backends, lazy `knowledge.json` | per-vaccine rule source; `ACTIVE` still `"hybrid"` |
| Engine | real for `influenza` + `dtp_booster`: 9 evaluators (boolean `applies`), 4 layers per card, conflicts, follow-ups by replay, refusals | tri-state rule results; evaluators `exposure`, `interval`, `dose_count`, `product_transition`, `pregnancy_window`; booklet line → `InterpretedBookletEntry`; local question parser |
| Server | nothing | `src/server/` and `src/routes/api/` do not exist: no Nebius, no ElevenLabs |
| Pipeline (dev environment) | deterministic part: PDF text, cantonal table, conflicts, verbatim validator, 117 pytest | rule rows for 8 vaccines, approval queue, Part A texts, update agent, watcher, auto-approve |
| Eval | placeholder `eval/run.ts`, console demo `eval/demo-b2.ts` | gold cases, booklet gold, runner, model measurement |
| Repo rules | — | `CLAUDE.md` / `AGENTS.md` still describe Lovable (T01) |

Ignore: `docs/hack/PLATEFORME.md`, `KICKOFF.md`, branch `claude/project-thread-rxgs0z` (Friday's Python engine design, superseded by the decision to keep the TS engine).

## 2. Order (Europe/Zurich)

```
09:40-10:30  T01 repo rules · T04 tri-state      | T05 Nebius wrapper  | T03 banner
10:30-13:00  T13 flu+dT rows → T14 zoster, T15 pneumo · T11 evaluators   | T06 booklet server → T07 interpret | T28 how it works
13:00-15:00  T16-T19 other vaccines · T12 switch · T20 Part A · T21 approve · T25/T26 eval | T09 parser · T27 gold + D6 | T10 voice · T29 polish
15:00        T30 pre-milestone review       16:00 MILESTONE "defined knowledge base"
after 16:00  T24 update agent → T31 watcher → T32 auto-approve → T33 RAG bonus · T22, T23
```

Critical path: T04 → T11 → T13/T14/T15 → T12 (real cards for the Rochat demo) and T05 → T06 → T07 (booklet B2 read for real).
If late, cut in this order: RAG bonus (T33) · auto-approve (T32) · review page (T22) · voice (T10) · LLM part of the parser (T09 step 3) · one Nebius model only (T27) · vaccines after zoster + pneumococcal (T16-T19 show "information missing, check D01 p.X").
Never cut: sources on every card; "I don't know, check X"; "Show calculation" on ≥ 2 vaccines; DE/FR parity; doctor/medical-order cases; 0 safety errors in the eval.

---

## 3. Tasks

### T01 · Update repo rules for a team without Lovable
**Owner:** RayaneNasri · **Milestone:** 16:00 defined knowledge base · **Labels:** area:infra, P0-demo · **Depends on:** —

**Why:** every teammate's Claude Code reads `CLAUDE.md` and `AGENTS.md`. They still say Lovable owns `main`, Lovable Secrets hold the keys, the front owner uses Lovable prompts, and lanes `back`/`kb` are tech-lead only. Agents following stale rules will refuse or misplace work.

- [ ] Step 1: In `CLAUDE.md`: remove the Lovable hosting, Secrets and MCP rules; set lanes to the three owners (Anis843: `src/components/`, `src/routes/*.tsx`, `src/i18n/ui.ts|display.ts`, `src/styles.css`, `public/`; WilenYaici: `src/server/booklet*`, `src/server/llm.ts`, `src/server/parse-question.ts`, `src/engine/booklet/`, `src/engine/parse-local.ts`, `eval/gold/booklets/`, `eval/booklets.ts`; RayaneNasri: everything else in `src/engine/`, `src/lib/`, `src/knowledge/`, `pipeline/`, `eval/`); workflow = feature branch + PR to `main`, merge commits, review by the file owner.
- [ ] Step 2: In `AGENTS.md`, drop the Lovable block (keep the front-end rules). Point both files to this plan.
- [ ] Step 3: Commit `working repo-rules-no-lovable` and open a PR; teammates pull before starting their issues.

### T02 · Run the demo without Lovable (local first, optional public deploy)
**Owner:** RayaneNasri · **Milestone:** 16:00 defined knowledge base · **Labels:** area:infra, P0-demo · **Depends on:** —

**Context:** Lovable is dropped (decision of Sat 09:19). The app stays TanStack Start; secrets were meant for Lovable Secrets and must now live in `.env` locally (never committed) and in the deploy target's secret store. Confirmed by RayaneNasri (Sat 09:22): the demo runs locally on the demo laptop; a Vercel or Cloudflare deploy only if a public URL is needed. The night report says the lazy `knowledge` chunk and the "still loading" case were never checked outside dev.

- [ ] Step 1: Write `.env.example` with the names only: `NEBIUS_API_KEY`, `NEBIUS_MODEL`, `ELEVENLABS_API_KEY`. Each teammate puts their own Token Factory key in `.env`.
- [ ] Step 2: `bun run build && bun run preview`; run the narrow flow at 1024×768: demo booklet B2 → confirm one entry → influenza + dT cards with source chips and "Show calculation" (dT trace 07.09.2004 → age 45 → 20 years → 07.09.2024 → due) → canton VD: dT card changes and cites Rules 182 → DE: same dates → `/explain` FR → "Yellow fever?" → "I don't know, check healthytravel.ch".
- [ ] Step 3: DevTools "Slow 3G", hard-reload `/consultation`, submit at once; record what the screen shows (Review Focus 1).
- [ ] Step 4: Network panel during a consultation without booklet: only static chunks. Console: 0 errors.
- [ ] Step 5: If a public URL is chosen: check the nitro preset for the target with Context7 before touching `vite.config.ts` (today set by `@lovable.dev/vite-tanstack-config`), deploy, `curl <url>/api/ping`. Record the choice as a `D<n>` entry.
- [ ] Step 6: Post results as a comment; one bug issue per failure.

### T03 · Conflict banner shows readable side names and translated labels
**Owner:** Anis843 · **Milestone:** 16:00 defined knowledge base · **Labels:** area:front, P0-demo · **Depends on:** —

**Context:** this is the wow moment of `CASE.md` (NE pneumococcal: cantonal arrêté "not on the list" vs pharmaSuisse "allowed"). Today `src/components/verdict/ConflictBanner.tsx` line 15 prints `entry.sourceId` and `entry.value` prints the English table label ("Allowed", "Not in cantonal list").

**Files:** Modify `src/components/verdict/ConflictBanner.tsx`, `src/i18n/display.ts` (labels). Test: `src/test/result.test.tsx`.

**Interfaces:** Consumes `AppliedConflict.valueLabels?: TemplateRef[]` (same index as `conflict.entries`) and `render(ref, lang)` from the facade. Produces nothing new.

- [ ] Step 1: Write the failing test `conflict banner names both sides in the UI language`: render the NE result for a 67-year-old asking about pneumococcal (mock or hybrid backend), lang `fr`; assert the banner contains `canton de Neuchâtel (NE)` and does not contain `NE|pneumococcal`, `Allowed` or `Not in cantonal list`; same in `de` with `Kanton Neuenburg (NE)`.
- [ ] Step 2: Run `bun run test src/test/result.test.tsx`: FAIL.
- [ ] Step 3: Replace `{entry.sourceId}` with `{valueLabels?.[i] ? render(valueLabels[i], lang) : entry.sourceId}`. Map `entry.value` through a new `display.ts` lookup keyed by `PermissionLabel` (`"Allowed" | "Not in cantonal list" | "Follow-up doses only"`) with DE and FR strings; unknown values render unchanged. This is a label translation only: no decision logic.
- [ ] Step 4: `bun run test`: all pass. `bun run build`: OK.
- [ ] Step 5: Commit `working conflict-banner-labels` and open a PR to `main`.

### T04 · Tri-state rule functions (-1 undefined, 0 false, 1 true)
**Owner:** RayaneNasri · **Milestone:** 16:00 defined knowledge base · **Labels:** area:engine, P0-demo · **Depends on:** —

**Context:** decision of Sat 09:20: keep the TS engine, and express every rule as a function over the booklet reading + the pharmacist's inputs that returns `-1` (undefined), `0` (false) or `1` (true). Rule rows in `knowledge.json` keep their parameters and their citation: the citation is the proof shown on the card (Accuracy & sourcing 40 %), the function is the decision. Inputs already use `TriState` (`"yes" | "no" | "unknown"`).

**Files:** Modify `src/lib/contracts.ts` (add `Tri`, `CalculationStep.result?: Tri`), `src/knowledge/schema.ts` (mirror), `src/engine/types.ts`, every file of `src/engine/rules/`, `src/engine/recommendation.ts`, `src/engine/followups.ts`, `src/engine/rules/rules.test.ts`.

**Interfaces:**
- Produces `export type Tri = -1 | 0 | 1;` and `triOf(state: TriState): Tri` in `contracts.ts`.
- Each evaluator returns `{ applies: Tri; value; steps: CalculationStep[]; citations }` (today `applies` is a boolean). Combination: AND = minimum over `0 < -1 < 1` with `0` winning (any false → false; else any undefined → undefined; else true); OR = any true → true, else any undefined → undefined, else false.
- A card whose deciding rule is `-1` gets `information_missing` (or a follow-up question when one input would settle it); never a firm status.
- "Show calculation" displays each step with its `result` (-1/0/1 rendered by `src/i18n/answers.ts` as "unknown / no / yes", DE + FR).

- [ ] Step 1: Failing tests: `AND with one undefined and no false is undefined`; `AND with one false is false`; `OR with one true is true`; `unknown immunodeficiency makes zoster at 55 undefined → follow-up asked`; `every calculation step has a result`.
- [ ] Step 2: `bun run test src/engine`: FAIL. Implement. PASS; full `bun run test` (174 today) still green; purity test green.
- [ ] Step 3: Update `docs/case/ARCHITECTURE.md` §3 in 5 lines and add `D<n>` to `DECISIONS.md`. Commit `working tri-state-rules`.

### T05 · Nebius JSON wrapper and `/api/ping` smoke route
**Owner:** WilenYaici · **Milestone:** 16:00 defined knowledge base · **Labels:** area:server, P0-demo · **Depends on:** —

**Files:** Create `src/server/llm.ts`, `src/server/llm.test.ts`, `src/routes/api/ping.ts`. Modify `DECISIONS.md` (D19: Nebius model id and why, from `GET /v1/models`).

**Interfaces:**
- Produces `callNebiusJson<T>(req: { system: string; content: NebiusContent[]; schema: z.ZodType<T>; maxTokens?: number }): Promise<{ ok: true; data: T; meta: LlmCallMeta } | { ok: false; meta: LlmCallMeta }>` where `NebiusContent = { type: "text"; text: string } | { type: "image_url"; image_url: { url: string } }`.
- Behaviour pinned by `ARCHITECTURE.md` §5: `AbortSignal.timeout(20000)`, 1 retry on timeout or HTTP 5xx, 1 repair re-ask on invalid JSON or zod failure, then `{ ok: false }` with `meta.fallbackUsed = true`. `meta.provider = "nebius"`, `meta.model = process.env.NEBIUS_MODEL`. No body is ever logged.
- `/api/ping` GET returns `{ ok: true, hasNebiusKey: boolean, hasElevenLabsKey: boolean, model: string | null }`, never a key value.

- [ ] Step 1: Check `createServerFn` and server-route syntax for `@tanstack/react-start` 1.168 with Context7; check Nebius chat completions with `response_format` JSON schema and image input with the `researcher` subagent.
- [ ] Step 2: Write failing tests with a stubbed `fetch`: `times out after 20 s and falls back` (fake timers; `meta.error === "timeout"`, `meta.fallbackUsed === true`, `meta.retries === 1`); `repairs one invalid JSON answer` (first body not JSON, second valid → `ok: true`, `retries: 1`); `falls back after two invalid answers` (`error === "invalid_json"`); `never logs the request body` (spy on `console.*`: no call contains the prompt text).
- [ ] Step 3: `bun run test src/server/llm.test.ts`: FAIL. Implement. PASS.
- [ ] Step 4: `bun run dev`, `curl -s localhost:$PORT/api/ping` → `hasNebiusKey: true`. `curl … | grep -c "sk_\|xi-api-key"` = 0. `grep -rnE "from \"(node:)?fs\"|child_process" src/server src/routes/api` empty.
- [ ] Step 5: Publish, `curl https://<url>/api/ping` → `hasNebiusKey: true` (proves Lovable Secrets reach the Worker). Commit `working nebius-wrapper`.

### T06 · Booklet reader server function (Nebius vision transcribes, never interprets)
**Owner:** WilenYaici · **Milestone:** 16:00 defined knowledge base · **Labels:** area:server, P0-demo · **Depends on:** T05

**Files:** Create `src/server/booklet.ts` (server function `readBookletPage`), `src/server/booklet-schema.ts` (zod for `BookletReading`, strict), `src/server/booklet.test.ts`, `src/routes/api/booklet.ts` (POST, for curl), `scripts/smoke-booklet.ts`.

**Interfaces:**
- Consumes `callNebiusJson` (T05), types `ReadBookletRequest`, `BookletReading`, `BookletLine` from `src/lib/contracts.ts`.
- Produces `readBookletPage(req: ReadBookletRequest): Promise<BookletReading>` (exactly one image per call; the client runs up to 4 in parallel). On fallback: `status: "timeout" | "error"`, `lines: []`, `model.fallbackUsed: true`.

- [ ] Step 1: Write the system prompt (English) with the rules of `FABLE_KICKOFF.md` B4 step 2, verbatim intent: transcribe rows exactly as written; unreadable characters `[?]`; uncertain field → `null` + `low`; give `dateReadingsRaw` alternatives when ambiguous; never infer, normalise or convert dates, never map brands, never compute; do not transcribe names, addresses or the personal-data box (only birth date, postcode, allergies, remarks); barcodes not read.
- [ ] Step 2: Failing tests with stubbed `callNebiusJson`: `rejects a reading with an unknown key` (zod strict → fallback); `keeps null fields as null`; `returns status timeout with no lines on fallback`; `request with 2 images is rejected` (one page per call).
- [ ] Step 3: Implement; `bun run test src/server/booklet.test.ts` PASS.
- [ ] Step 4: Smoke on the laptop only (images go only to Nebius, are never copied or committed elsewhere): `bun run scripts/smoke-booklet.ts docs/case/data/03_Vaccination_booklets/B2_Rochat_p3-4.jpg` → prints lines; check by eye that B2's COVID entry in the flu section is read as written. Paste only counts and timing here (no patient data in the issue).
- [ ] Step 5: `bun run build`; commit `working booklet-server`.

### T07 · Booklet interpretation in the browser and real `readBooklet` in the facade
**Owner:** WilenYaici · **Milestone:** 16:00 defined knowledge base · **Labels:** area:engine, P0-demo · **Depends on:** T06

**Files:** Create `src/engine/booklet/interpret.ts`, `src/engine/booklet/interpret.test.ts`, `src/lib/resize-image.ts` (client-side, canvas). Modify `src/lib/engine.ts` (`readBooklet` of the real and hybrid backends). Keep `src/engine/booklet.ts` (review → history) unchanged.

**Interfaces:**
- Produces `interpretReading(readings: BookletReading[], kb: KnowledgeBase, today: IsoDate): BookletReview` (merges pages in order; one `InterpretedBookletEntry` per `BookletLine`, same order, no line dropped).
- Produces `resizeForUpload(file: File, longEdgePx = 2000): Promise<{ name: string; mimeType: "image/jpeg"; dataBase64: string }>`.
- Facade `readBooklet(files: File[]): Promise<BookletReview>` keeps its signature: resize → up to 4 parallel `readBookletPage` calls → `interpretReading`. A page in fallback → its section goes to `sectionsNotPhotographed` and the UI's manual entry path; never a mock reading. Mock reading only behind explicit `?mock=1`.
- Rules (from `ARCHITECTURE.md` §5): section from the printed heading (DE/FR/IT), never the page number; 2-digit years resolved between birth date and `today`, checked against the label EXP when present; brand → antigens via `kb.brandMappings`, else the label descriptor (e.g. "DTPa-IPV"), else `antigens: []` + confirmation; flags `misplaced_section`, `patient_reported`, `copied_entry`, `year_only`, `no_stamp`; `needsPharmacistConfirmation` if any confidence is `low` or any flag is set.

- [ ] Step 1: Failing tests (hand-written `BookletReading` fixtures inside the test, fictional, no pack file imported): `ambiguous FSME date keeps both readings` (`dateRaw "19/11.16"`, `dateReadingsRaw ["19.11.16","19.01.16"]` → `dateIso null`, `dateAlternatives ["2016-01-19","2016-11-19"]`, needs confirmation); `COVID product in the flu section is classed by product` (`vaccine "covid19"`, flag `misplaced_section`); `"(recopié)" is flagged copied_entry`; `two-digit year resolves after the birth year` (`"16.6.92"`, birth 1959 → `1992-06-16`); `unknown brand is kept for confirmation` (Review Focus 3: `antigens []`, `vaccine null`, needs confirmation, line present); `low date confidence forces confirmation` (Review Focus 2).
- [ ] Step 2: `bun run test src/engine/booklet`: FAIL. Implement. PASS. Purity test still passes.
- [ ] Step 3: Facade test in `src/lib/engine.test.ts`: `readBooklet never returns a mock reading when the server falls back` (stub server fn → fallback; expect `sectionsNotPhotographed` filled, no line from `src/mocks/booklets.ts`).
- [ ] Step 4: Browser, dev server: photograph-upload B2 (2 photos) from the laptop → review screen shows crops, raw reading, interpretation, confidence; confirm the COVID entry → result cards. Screenshot (fictional booklet) in this issue.
- [ ] Step 5: `bun run test`, `bun run build`; commit `working booklet-real`; open a PR to `main`. You edit only `readBooklet` in `src/lib/engine.ts` (file owned by RayaneNasri): request his review.

### T08 · Apply the mentor answers to the engine's provisional choices
**Owner:** RayaneNasri · **Milestone:** 16:00 defined knowledge base · **Labels:** area:engine, needs-mentor, P0-demo · **Depends on:** mentor answers from the 10:00 partner slot

**Context:** `docs/night-report-back.md` §4 lists 7 choices made at night without validation: "Follow-up doses only" → doctor (mentor Q5); unknown status → medical order for every vaccine (D03 p3); OKP evaluated at 2027-01-01 (Q1); flu window start encoded as 15.10 (Q8); medical-order layer only with an OKP indication or a referral; pregnancy and injury never asked unprompted; at most 3 replayed follow-ups.

- [ ] Step 1: For each choice, read the mentor answer from the 10:00 slot (ask the teammate who attended). Unchanged → note "confirmed by <name>, <time>" in D18. Changed → write the failing engine test with the mentor's expected value first.
- [ ] Step 2: Change the rule row (kb lane) when the answer is a rule fact, the engine when it is a policy. No number in engine code.
- [ ] Step 3: `bun run test` + `bun run eval` (once T26 exists); update `CASE.md` "TO VERIFY" lines that are now answered. Commit `working mentor-answers`.

### T09 · Question parser: local first, Nebius fallback
**Owner:** WilenYaici · **Milestone:** 16:00 defined knowledge base · **Labels:** area:engine, area:server, P1 · **Depends on:** T05

**Files:** Create `src/engine/parse-local.ts`, `src/engine/parse-local.test.ts`, `src/server/parse-question.ts`, `src/routes/api/parse.ts`. Modify `src/lib/engine.ts` (`parseQuestion`).

**Interfaces:**
- Produces `parseLocal(text: string, uiLang: Lang, kb: KnowledgeBase): ParsedQuestion` with `parser: "local"`, `model.provider: "none"`. Vaccine synonyms DE/FR come from `kb.glossary` or a list in `src/engine/parse-local.ts` that holds words only, no medical number.
- Produces server function `parseQuestionLlm(req: ParseQuestionRequest): Promise<ParsedQuestion>` with `parser: "llm"`.
- Facade `parseQuestion(text, lang)` (signature unchanged): local; if `confidence === "low"` or `unparsed.length > 0` → server; server fallback → return the local result (chips stay editable). The UI already says "do not type a name".

- [ ] Step 1: Failing tests: `GSK Q1 in German` ("Patient, 55 Jahre, möchte heute Grippe- und Gürtelrose-Impfung. Zusammen? Bezahlt? In meinem Kanton?") → `types` contains 10, 6, 3; `vaccines` = `["influenza","zoster"]`; `ageYears 55`; `canton null`. `same question in French` ("Patient de 55 ans, grippe et zona aujourd'hui. Ensemble ? Remboursé ? Dans mon canton ?") → same fields. `Swiss French forms` (Review Focus 5): "rappel tétanos, 67 ans, Neuchâtel" → `dtp_booster`, 67, `NE`; "2000 Neuchâtel" → `NE`. `brand question is refused` ("Quel vaccin de marque contre le zona ?") → `refusal.reason "brand_choice"`. `out of scope vaccine` ("Gelbfieber?") → `outOfScopeVaccineRaw` not null, `vaccines []`.
- [ ] Step 2: FAIL → implement → PASS.
- [ ] Step 3: Server part with stubbed `callNebiusJson`: output zod-validated against `ParsedQuestion`; fallback returns `status "error"`. `curl -X POST localhost:$PORT/api/parse -d '{"text":"…","uiLang":"fr"}'`.
- [ ] Step 4: `bun run test`, build; commit `working parser`.

You edit only `parseQuestion` in `src/lib/engine.ts` (owned by RayaneNasri): request his review on the PR.

### T10 · ElevenLabs read-aloud of Part A, server and button (reviewed text only)
**Owner:** Anis843 · **Milestone:** 16:00 defined knowledge base · **Labels:** area:server, area:front, sponsor:elevenlabs, P2-cut-first · **Depends on:** T05

**Context:** prize "Best Project Built with ElevenLabs". `CLAUDE.md`: TTS of the reviewed Part A text in DE and FR, key never in the client; keep test strings short.

**Files:** Create `src/server/voice.ts`, `src/routes/api/voice-token.ts` (or `src/routes/api/tts.ts`, per D20), `src/server/voice.test.ts`. Modify `src/lib/engine.ts` (new facade function; review by RayaneNasri), `DECISIONS.md` (D20: SDK/endpoint, model, voice per language, token vs server-streamed audio, measured time to first audio).

**Interfaces:**
- Produces facade `readAloud(vaccine: VaccineId, lang: MandatoryLang): Promise<{ ok: true; audio: Blob } | { ok: false }>`. The server receives only `vaccine` and `lang`, looks the text up in `knowledge.json` (`patientExplainers`), and speaks exactly `protectsAgainst + whyRecommended + nextStep` of that language. The client never sends free text to speak, so nothing but reviewed text can be voiced and no patient data reaches ElevenLabs.
- If D20 picks a client-side token instead, keep `VoiceTokenResponse` and still restrict the text to `patientExplainers`; record why.

- [ ] Step 1: `researcher` subagent: current ElevenLabs TTS docs (endpoint, multilingual model for DE and FR, streaming, single-use tokens). Write D20.
- [ ] Step 2: Failing tests (stubbed `fetch`): `speaks only the stored explainer text` (request body text equals the explainer fields joined); `rejects an unknown vaccine id` (400, no ElevenLabs call); `never returns the API key` (response headers and body contain no `xi-api-key`).
- [ ] Step 3: Implement → PASS. `curl` smoke with a short explainer; measure time to first byte; note it in D20.
- [ ] Step 4: Front: Replace `voicePlaceholder` in `src/components/patient/voice.ts` with a call to `readAloud(vaccine, lang)` from `src/lib/engine.ts`; play the returned `Blob` with an `<audio>` element; button shows loading, stop, and on `{ ok: false }` a toast "read-aloud unavailable" (DE + FR in `src/i18n/ui.ts`). Test in `src/test/patient.test.tsx`: `read-aloud sends only vaccine and language` (spy on the facade). 
- [ ] Step 5: Commit `working voice`.

### T11 · Engine evaluators for the remaining rule types
**Owner:** RayaneNasri · **Milestone:** 16:00 defined knowledge base · **Labels:** area:engine, P0-demo · **Depends on:** T04

**Context:** `src/engine/rules/` covers 9 of the 15 `RULE_TYPES`. The demo needs zoster (dose 2 at 2 months: `interval`, `dose_count`), pneumococcal (PCV vs PPV23: `product_transition`), TBE (`exposure`, `dose_count`), RSV maternal (`pregnancy_window`).

**Files:** Create `src/engine/rules/exposure.ts`, `interval.ts`, `dose-count.ts`, `product-transition.ts`, `pregnancy-window.ts`. Modify `src/engine/recommendation.ts` (dispatch), `src/engine/rules/rules.test.ts`, `src/i18n/answers.ts` (new step and reason templates, DE + FR), `src/engine/__fixtures__/test-kb.ts`.

**Interfaces:** each evaluator has the shape of the existing ones in `src/engine/rules/` (`{ applies, value, steps: CalculationStep[], citations }`), reading `ExposureRule`, `IntervalRule`, `DoseCountRule`, `ProductTransitionRule`, `PregnancyWindowRule` from `contracts.ts`. Rule parameters only; no number in code (the purity test scans for it).

- [ ] Step 1: Failing tests, one per evaluator, with fixture rows built in `test-kb.ts` (values from `CASE.md`): `interval: zoster dose 2 due 2 months after 2026-10-15` → next dose `2026-12-15`, status `not_yet_due` on `2026-12-05`; `dose_count: TBE 2 of 3 doses → catch_up_needed` (doses 2020-04-02, 2020-05-04); `exposure: TI resident asked about tick-area stays` (follow-up question emitted, answer "no" → `not_indicated`); `product_transition: PPV23 only does not count as PCV` (65+ → conjugate dose recommended); `pregnancy_window: outside the window → not_indicated`.
- [ ] Step 2: `bun run test src/engine/rules`: FAIL. Implement. PASS. `src/engine/purity.test.ts` PASS.
- [ ] Step 3: DE/FR parity test covers the new template keys. Commit `working engine-evaluators`.

### T12 · Per-vaccine rule source and automatic real/mock split
**Owner:** RayaneNasri · **Milestone:** 16:00 defined knowledge base · **Labels:** area:engine, P0-demo · **Depends on:** T11 (T13 to see real rows)

**Context:** today `mergeKnowledge` ignores the whole fixture as soon as `knowledge.json` has one rule (`docs/night-report-back.md` §5.3), and `REAL_VACCINES` is a hard-coded list.

**Files:** Modify `src/lib/engine.ts`, `src/lib/engine.test.ts`.

**Interfaces:**
- `mergeKnowledge(official, narrow)`: per vaccine, use official rules if `official.rules` has any row for that vaccine, else the fixture rows of that vaccine.
- Replace the constant with `realVaccines(kb: KnowledgeBase): VaccineId[]` = vaccines having at least one `recommendation`-layer rule. The hybrid backend answers those with the engine and the others with the mock card (MOCK badge stays). When all 8 are real, `knowledgeVersion` loses the `-mock` suffix and the badge disappears.
- While the knowledge chunk loads, the facade returns a pending state the UI can show (no throw reaching an error page). Coordinate the exact shape with Anis843 in the issue before coding; do not change other signatures.

- [ ] Step 1: Failing tests: `official zoster rows do not hide the influenza fixture rows`; `a vaccine with coverage rows only stays information_missing` (Review Focus 4: status `information_missing`, permission not `pharmacy_may_vaccinate`); `no mock card for a vaccine that has recommendation rows`; `evaluation before the chunk loads does not throw to the page` (Review Focus 1).
- [ ] Step 2: FAIL → implement → PASS; full `bun run test`.
- [ ] Step 3: Browser: Rochat flow shows no MOCK badge on real cards. Commit `working per-vaccine-switch`.

### T13 · Rule rows for influenza + dT into `knowledge.json`, with review queue
**Owner:** RayaneNasri · **Milestone:** 16:00 defined knowledge base · **Labels:** area:kb, P0-demo · **Depends on:** —

**Context:** `pipeline/navkb/build.py` does not read rule proposals yet. The 30 fixture rows of `eval/kb_min.py` (quotes already validated) are the starting set for these two vaccines.

**Files:** Create `pipeline/proposals/influenza.jsonl`, `pipeline/proposals/dtp_booster.jsonl`, `pipeline/navkb/proposals.py`, `pipeline/navkb/review_queue.py`, `pipeline/review/decisions.csv` (RayaneNasri fills), `pipeline/tests/test_proposals.py`. Modify `pipeline/navkb/candidate.py` (add rules), `pipeline/navkb/__main__.py`, `package.json` (no new script needed if `kb:build` covers it).

**Interfaces:**
- One JSONL line = one `Rule` (camelCase, `contracts.ts`), `reviewStatus "proposed"`. `kb:validate` turns valid rows into `validated`; rows whose id is `approve` in `pipeline/review/decisions.csv` (columns `id,decision,reviewedBy,comment`; decision ∈ `approve|reject|needs_mentor`) become `approved` with `reviewedBy`/`reviewedAt`.
- `kb:build` writes `pipeline/review/queue_<vaccine>.csv` (id, vaccine, type, layer, params, quote, doc, page, skeptic, decision, comment) for B.
- Only `validated` and `approved` rows go into `knowledge.json`; `rejected` never; `needs_mentor` kept with that status (engine shows the "not reviewed" badge).

- [ ] Step 1: Failing pytest: `proposal with altered quote fails validation with its id`; `approved decision sets reviewedBy`; `rejected row is not in knowledge.json`; `build is byte-identical twice`.
- [ ] Step 2: Port the 30 rows of `eval/kb_min.py` into the two JSONL files (same ids); add missing rows using the page pointers of `FABLE_KICKOFF.md` B2-narrow; one skeptic subagent per vaccine writes `pipeline/build/skeptic_<vaccine>.md`.
- [ ] Step 3: `bun run kb:build && bun run kb:test` green; `jq '[.rules[] | select(.vaccine=="influenza" or .vaccine=="dtp_booster") | .reviewStatus] | group_by(.) | map({(.[0]): length}) | add' src/knowledge/knowledge.json`.
- [ ] Step 4: `bun run test` still 100 % (engine now reads official rows for these two vaccines). Commit `working rules-flu-dt`; then approve the rows (T21).

### T14 · Rule rows: zoster
**Owner:** RayaneNasri · **Milestone:** 16:00 defined knowledge base · **Labels:** area:kb, P0-demo · **Depends on:** T13, T11

**Where to look (re-check each page):** D01 p6-7 (note 17), p15, p24, p33-34, p43; D02 §4.17 p19 ("adjuvantierten Subunit-Impfstoff": name the type, never a brand); D03 p3-4.
**Acceptance values (`CASE.md`):** test 3 (B2, dose 1 2026-10-15 → dose 2 2026-12-15, `not_yet_due`, NE allowed min age 65, Rules 101); test 1 (55 y immunocompetent → not recommended before 65; immunodeficiency → medical order); test 11 (66 y immunocompetent in NE → recommended, allowed).

- [ ] Step 1: Extractor subagent writes `pipeline/proposals/zoster.jsonl` (rules of `FABLE_KICKOFF.md` B2 prompt: one fact per row, verbatim quotes ≤ 300 chars with page, adults 16+, layers recommendation / coverage (`validFrom 2027-01-01`) / medical_order / coadministration, no permission rows, interpretation → `needs_mentor` with the question in `notes`). New template keys → `src/i18n/answers.ts` (DE + FR) via the back lane.
- [ ] Step 2: Skeptic subagent → `pipeline/build/skeptic_zoster.md`; disagreements become `needs_mentor` or a fix, never a silent delete.
- [ ] Step 3: `bun run kb:build && bun run kb:test`; engine test for acceptance tests 3, 1 (zoster part) and 11 in DE and FR.
- [ ] Step 4: Commit `working rules-zoster`; queue ready for B (T21).

### T15 · Rule rows: pneumococcal
**Owner:** RayaneNasri · **Milestone:** 16:00 defined knowledge base · **Labels:** area:kb, P0-demo · **Depends on:** T13, T11
**Where to look:** D01 p2, p6-7 (note 16), p15-16, p18-19, p26-28, p33-34; D02 §4.8 p10-11 (`product_transition` PCV13/15/20/21/PPV23).
**Acceptance values:** test 4 (B2, 67, no PCV → 1 conjugate dose recommended; NE "Not in cantonal list" vs pharmaSuisse "Allowed" → `doctor_needed`, both passages); demo: canton ZH → `pharmacy_may_vaccinate` (Rules row 207).
Steps as T14 (proposals → skeptic → build/test → acceptance tests 4 + ZH flip in DE and FR → commit `working rules-pneumococcal`).

### T16 · Rule rows: COVID-19
**Owner:** RayaneNasri · **Milestone:** 16:00 defined knowledge base · **Labels:** area:kb, P1 · **Depends on:** T13, T11
**Where to look:** D01 p6, p16, p29-30, p32-34; D02 §4.16 p17-18; seeded conflict "COVID-19 preferred period" (D01 p16/p30 vs p29).
**Acceptance values:** demo card (B2, last dose 2025-11-03 + 6 months → due, D01 p30).
Steps as T14 (commit `working rules-covid19`).

### T17 · Rule rows: TBE
**Owner:** RayaneNasri · **Milestone:** 16:00 defined knowledge base · **Labels:** area:kb, P1 · **Depends on:** T13, T11
**Where to look:** D01 p22, p37; D02 §4.11 p14.
**Acceptance values:** test 2 (B1 "19/11.16": booster due under both readings, D01 p22); test 5 (B4: 2 doses 2020 → `catch_up_needed`; how to catch up not in D01 → say so); test 10 (TI: ask about stays north of the Alps).
Steps as T14 (commit `working rules-tbe`).

### T18 · Rule rows: RSV
**Owner:** RayaneNasri · **Milestone:** 16:00 defined knowledge base · **Labels:** area:kb, P1 · **Depends on:** T13, T11
**Where to look:** D01 p1-2, p9-10, p22, p29, p32, p34, p43; D05 p1, p4, p6-11; D02 §4.20 p21. Seeded conflict "RSV adult age bands" (D05 used, D01 shown; mentor question 7).
**Acceptance values:** test 7 (BE, 78 → recommended single dose, BE allowed Rules 33, not OKP-covered → "allowed here, not covered"; self-pay rules not in the pack: say so).
Steps as T14 (commit `working rules-rsv`).

### T19 · Rule rows: meningococcal
**Owner:** RayaneNasri · **Milestone:** 16:00 defined knowledge base · **Labels:** area:kb, P2-cut-first · **Depends on:** T13, T11
**Where to look:** D01 p6, p14, p16, p18-19, p25-26, p33-34, p37-39; D02 §4.9 p12, §4.10 p13 (adult = catch-up until the 20th birthday).
**Acceptance values:** test 6 (B5, MenB "1/2" 2026-09-12 → dose 2 due since 2026-10-12, before 2027-09-30; VD "Not in cantonal list" Rules 184 → `doctor_needed`).
Steps as T14 (commit `working rules-meningococcal`).

### T20 · Part A patient explainers (8 vaccines, DE + FR, draft)
**Owner:** RayaneNasri · **Milestone:** 16:00 defined knowledge base · **Labels:** area:kb, P0-demo · **Depends on:** T13

**Files:** Create `pipeline/patient_texts/<vaccine>.<de|fr>.md` (16 files), `pipeline/navkb/explainers.py`, test in `pipeline/tests/test_explainers.py`. Modify `pipeline/navkb/candidate.py`.

**Interfaces:** produces `knowledge.json.patientExplainers: PatientExplainer[]`, one per `VACCINE_IDS` entry, `status "draft"`, `reviewedBy null`. Each sentence has a citation into the pack (validated verbatim like rules). `sideEffects: null` unless the mentors name a citable source (mentor question 10). Short sentences, plain language, generic product types, no brand.

- [ ] Step 1: Failing pytest: `every vaccine has DE and FR text`; `every explainer citation passes the validator`; `no brand name from the booklets appears` (list: Shingrix, Boostrix, Revaxis, Pneumovax, Comirnaty, Spikevax, Vaxigrip, Efluelda, FSME-Immun, Encepur, Menveo, Bexsero); `sideEffects is null without a citation`.
- [ ] Step 2: Write texts (Rochat demo first: influenza, covid19, zoster, dtp_booster, pneumococcal), build, PASS.
- [ ] Step 3: Commit `working part-a-texts`; a French-speaking teammate reads the FR texts (comment on this issue); after review, set `status "reviewed"`, `reviewedBy` = reviewer's login.

### T21 · Approve rule rows (human in the loop: approve / reject / needs_mentor)
**Owner:** RayaneNasri · **Milestone:** 16:00 defined knowledge base · **Labels:** area:kb, human-review, P0-demo · **Depends on:** T13 (then each of T14-T19)

**Why:** only `approved` rows remove the "rule not yet reviewed" badge; Safety & feasibility (30 %) asks for traceable, reviewed rules.

- [ ] Step 1: For each `pipeline/review/queue_<vaccine>.csv`, open the cited PDF page (`docs/case/data/01_Official_documents/`), check that the quote is on that page and justifies every parameter.
- [ ] Step 2: Write one line per row in `pipeline/review/decisions.csv`: `id,decision,reviewedBy,comment` with `decision` ∈ `approve|reject|needs_mentor`, `reviewedBy` = `RayaneNasri`.
- [ ] Step 3: Order: influenza, dtp_booster, zoster, pneumococcal, covid19, tbe, rsv, meningococcal. Commit `working review-<vaccine>` after each vaccine; rebuild with `bun run kb:build`.
- [ ] Step 4: Count approved / rejected / needs_mentor per vaccine and put the numbers in the D2 / D7 entries ("rules reviewed / rejected: TO MEASURE").

### T22 · `kb:review` local review page (optional)
**Owner:** RayaneNasri · **Milestone:** Knowledge-base update agent · **Labels:** area:kb, P2-cut-first · **Depends on:** T13
Only if T21 is slow with CSV. `pipeline/navkb/review.py` (`bun run kb:review`, `http.server` on `127.0.0.1:8765`): rendered PDF page (pymupdf) with the quote highlighted, params, skeptic note, approve / reject / needs_mentor buttons writing `pipeline/review/decisions.csv`. Test: one pytest that posts a decision and reads it back. Commit `working kb-review`.

### T23 · Cite the pharmaSuisse side of conflicts from D04 in the pipeline
**Owner:** RayaneNasri · **Milestone:** 16:00 defined knowledge base · **Labels:** area:kb, P2-cut-first · **Depends on:** —
**Context:** `docs/night-report-back.md` defect 3: the engine works around it in `src/engine/conflicts.ts`. Fix at the source in `pipeline/navkb/conflicts.py` (D04 page 1 legend, verbatim), rebuild, then remove the workaround and keep the engine test that checks the D04 citation. Commit `working conflicts-d04`.

### T24 · Update agent: propose a diff, a human applies
**Owner:** RayaneNasri · **Milestone:** Knowledge-base update agent · **Labels:** area:kb, P1 · **Depends on:** T13, T26

**Why:** judges ask how the tool "still works when a fact changes" and "how it would be kept up to date" (D8).

**Files:** Create `pipeline/navkb/update.py`, `.claude/skills/kb-update/SKILL.md`, `pipeline/tests/test_update.py`. Modify `package.json` (`kb:apply`).

**Interfaces:** `python -m navkb update --doc <DocId> --file <path>` → `pipeline/updates/<date>-<doc>/PROPOSAL.md` + `proposal.json` (`UpdateProposal`) + `candidate/knowledge.json`; `bun run kb:apply <folder>` (human only) writes `knowledge.json`, bumps `knowledgeVersion`, appends a `changeLog` entry (DE + FR summary, `approvedBy`), refuses if the candidate's tests are red. Never touches files in `docs/case/data/`.

- [ ] Step 1: Failing pytest `demo update flips NE pneumococcal`: copy the cantonal table to `pipeline/build/`, set NE|Pneumococcal to "Allowed" in the copy, run update → proposal removes the NE pneumococcal conflict; the original xlsx sha256 is unchanged; `knowledge.json` unchanged until `kb:apply`.
- [ ] Step 2: FAIL → implement → PASS.
- [ ] Step 3: Commit `working update-agent`; add the demo command to `DECISIONS.md` D8.

### T25 · Gold consultation cases for the 12 acceptance tests
**Owner:** RayaneNasri · **Milestone:** 16:00 defined knowledge base · **Labels:** area:eval, P0-demo · **Depends on:** —

**Rule:** cases are written from the documents, never by running the engine. A failure is never fixed by changing the expected value: report it.

**Files:** Create `eval/cases/<nn>-<slug>.json` (at least one per `CASE.md` acceptance test 1-12, plus fact-change variants of test 11).

**Interfaces (format pinned by `FABLE_KICKOFF.md` B7):**
```json
{ "id": "", "title": "", "today": "2026-12-05", "input": {"…": "PatientInput"},
  "sourcesOfTruth": [{ "doc": "D01", "page": 15, "quote": "" }],
  "expect": { "cards": { "<VaccineId>": { "status": "", "permission": "", "coverage": "", "nextDoseDate": "" } },
              "refusal": false, "followUpsInclude": [] } }
```
`input` must type-check as `PatientInput` (`src/lib/contracts.ts`); no real names (booklet patients are referred to by booklet id B1-B5 only).

- [ ] Step 1: Write the 12 cases; each `expect` field backed by a `sourcesOfTruth` quote; fields marked TO VERIFY in `CASE.md` are left out of `expect` and listed in `title`.
- [ ] Step 2: `bunx tsc --noEmit` on a tiny loader, or `bun run eval` once T26 lands: 0 unreadable cases.
- [ ] Step 3: Commit `working eval-cases`.

### T26 · Eval runner (`bun run eval`)
**Owner:** RayaneNasri · **Milestone:** 16:00 defined knowledge base · **Labels:** area:eval, P0-demo · **Depends on:** T25

**Files:** Replace `eval/run.ts`; create `eval/run.test.ts`; output `eval/out/report.json`, `eval/out/report.md` (gitignored or committed: decide in the issue).

**Interfaces:** reads `eval/cases/*.json` and optional `KB_PATH`; evaluates each case once through `src/engine` with `today`; renders every `TemplateRef` in DE and FR. Reports: accuracy per field and per vaccine; **safety errors** (expected `doctor_needed` / `medical_order_needed` / `unknown` / `information_missing`, got `pharmacy_may_vaccinate` or a firm status), each listed, target 0; DE/FR parity (dates, numbers, doc ids, pages identical); latency p50/p95 over 100 runs. Exit code 1 if any safety error. Writes `testScore` input for the next `kb:build`.

- [ ] Step 1: Failing test `a safety error makes the run exit 1` with a synthetic case.
- [ ] Step 2: FAIL → implement → PASS. `bun run eval` → `cat eval/out/report.md`.
- [ ] Step 3: Put the numbers in `DECISIONS.md` (measurement log: command + N). Commit `working eval`.

### T27 · Booklet gold and vision model measurement (D6)
**Owner:** WilenYaici · **Milestone:** 16:00 defined knowledge base · **Labels:** area:eval, sponsor:nebius, P1 · **Depends on:** T06

**Files:** Create `eval/gold/booklets/<B1..B5>.json` (from `docs/case/DATA_MAP.md` §6, one object per entry with the fields of `BookletLine`; `eval/gold` is excluded from any public copy), `eval/booklets.ts`, output `eval/out/booklets.json`.
- [ ] Step 1: transcribe the gold for the 68 entries; unreadable in the photo → `null`.
- [ ] Step 2: `bun eval/booklets.ts` over the 12 images with 2-3 Nebius vision models (`GET /v1/models`; your own Token Factory key), long edge 1600 vs 2400: exact match date / product / lot / doseNote, hallucinations (non-null where gold is null), recall of entries to confirm (B1-12, B4-13), valid JSON %, p50/p95 latency.
- [ ] Step 3: Fill the D6 table in `DECISIONS.md`; set `NEBIUS_MODEL` to the winner. Commit `working eval-booklets`.

### T28 · "How it works" page
**Owner:** Anis843 · **Milestone:** 16:00 defined knowledge base · **Labels:** area:front, P1 · **Depends on:** T13 (works with 0 rules)
Implement with Claude Code, using `docs/case/LOVABLE_PROMPTS.md` prompt 7 as the spec (Lovable is no longer used) (data from `getKnowledgeBase()` and `describeRule(rule)`, display only; `testScore null` → "Not measured yet", never a placeholder number). Definition of done from the prompt: D01-D05 + T02 with version and date; filter "Zona"; search "20 Jahre" finds the dT rule; NE and tetanus conflicts shown; direct link works. Add a test in `src/test/` for the "Not measured yet" case. Commit `working how-it-works`.

### T29 · Polish, states and live tablet check
**Owner:** Anis843 · **Milestone:** 16:00 defined knowledge base · **Labels:** area:front, P1 · **Depends on:** T07, T12
Implement `docs/case/LOVABLE_PROMPTS.md` prompt 8 as the spec (no data-flow change). Then, on a real tablet or a real browser: 1024×768 and 768×1024 on every route, rear-camera capture of a booklet page, console empty, no horizontal scroll, FR everywhere with no German or English left. Post screenshots. Commit `working polish`.

### T30 · Pre-milestone review at 15:00
**Owner:** RayaneNasri · **Milestone:** 16:00 defined knowledge base · **Labels:** area:infra · **Depends on:** —
CP3: `reviewer` subagent on 20 random approved rules (PDF page read, quote justifies each parameter) + the 7 triggers of D03 p3-4 vs the engine. Then the 10 checks of `FABLE_KICKOFF.md` §5 CP1 + `bun run eval` (0 safety errors); only fixes under 1 h before 16:00. Post findings here; each blocker becomes an issue.

### T31 · Source watcher: detect changes on official sites and notify the developer
**Owner:** RayaneNasri · **Milestone:** Knowledge-base update agent · **Labels:** area:agent, P1 · **Depends on:** T24

**Context:** strategy of the thread: the agent watches the government sources 24/7, computes the difference and its impact on the rules, notifies the developer and waits for approval.

**Files:** Create `pipeline/navkb/watch.py`, `pipeline/sources/watchlist.json` (URLs from `04_Sources_metadata.xlsx` column URL: id, url, last sha256), `pipeline/tests/test_watch.py`.

**Interfaces:** `python -m navkb watch [--once]` fetches each URL (HTTP GET, ETag/Last-Modified, sha256 of the body), and on a change downloads the new file into `pipeline/build/incoming/<id>/`, runs `navkb update` (T24) and sends a notification (one channel, decided in a `D<n>` entry: e-mail, Slack webhook or GitHub issue) with the `PROPOSAL.md` summary. It never writes `knowledge.json`. Scheduling (cron/GitHub Action) is documented, not required for the demo.

- [ ] Step 1: Failing pytest with a local HTTP fixture server: `unchanged source sends nothing`; `changed source creates a proposal and one notification`; `fetch error is reported, not treated as a change`.
- [ ] Step 2: FAIL → implement → PASS. Commit `working source-watcher`.

### T32 · Auto-approve mode, published as "not reviewed"
**Owner:** RayaneNasri · **Milestone:** Knowledge-base update agent · **Labels:** area:agent, area:engine, P2-cut-first · **Depends on:** T24

**Context:** idea of the thread: an `autoapprove` mode makes the system autonomous; a version published that way is tagged "not reviewed".

**Interfaces:** `bun run kb:apply <folder> --auto` applies a proposal only if its candidate tests are green and 0 safety errors in `bun run eval`; it sets `changeLog[].approvedBy = null`, appends `+auto` to `knowledgeVersion`, and marks changed rules `reviewStatus "validated"`. The UI already shows the "rule not yet reviewed" badge for non-approved rules; Anis843 adds a global "unreviewed version" banner when `knowledgeVersion` ends with `+auto` (strings DE + FR).

- [ ] Step 1: Failing tests: `auto mode refuses a candidate with a safety error`; `auto-applied version carries +auto and approvedBy null`; `banner shows for +auto versions` (front test).
- [ ] Step 2: FAIL → implement → PASS. Commit `working auto-approve`.

### T33 · Bonus: RAG answer for edge-case questions, labelled "AI can make mistakes"
**Owner:** RayaneNasri · **Milestone:** Knowledge-base update agent · **Labels:** area:server, area:front, P2-cut-first · **Depends on:** T05

**Context:** bonus idea of the thread. It must never produce a verdict card: it answers only questions the engine refuses as out of scope (`Refusal.reason "non_vaccination_topic"` or no rule matches), in a separate panel with a fixed banner "AI can make mistakes / L'IA peut se tromper", and every sentence links to a retrieved passage (doc, page). Decide first in a `D<n>` entry whether this weakens guardrail 1 ("cited answers") in front of the jury.

- [ ] Step 1: Retrieval over the page texts of pipeline 1 (`pipeline/build/text/`), exported as a small index the server can read (no `fs` on the Worker: bundle it as JSON). Nebius generates with the passages; zod output `{ sentences: { text, docId, page }[] }`; any sentence without a valid passage is dropped.
- [ ] Step 2: Tests: `never called for an in-scope vaccine question`; `sentence without passage is dropped`; `banner always rendered`.
- [ ] Step 3: Commit `working rag-bonus`.
