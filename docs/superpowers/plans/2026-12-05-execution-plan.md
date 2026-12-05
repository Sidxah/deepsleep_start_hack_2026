# Trusted Vaccine Navigator: execution plan to submission (Sat 5 – Sun 6 Dec 2026)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.
> Each task below is also a GitHub issue (title `T<nn> · …`). Work from the issue; this file is the map. Read `CLAUDE.md` first: its rules override anything here.

**Goal:** take `main` from "7 screens + real engine for 2 vaccines" to the full demo flow of `CASE.md` (8 vaccines, real booklet reader, read-aloud, eval numbers) by the Sat 22:00 freeze, then ship the submission by Sun 07:30.

**Architecture:** unchanged (`CLAUDE.md`, "Architecture principle"): official sources → pipeline 1 (offline Python) → `src/knowledge/knowledge.json` → pure TS engine in the browser → `TemplateRef` rendered by `src/i18n/answers.ts`. The server only transcribes (booklet), parses (question) and speaks (Part A text). No LLM writes a verdict.

**Tech Stack:** TanStack Start 1.168 (React 19, TS, Tailwind, shadcn) on a Cloudflare Worker via Lovable Publish; bun + vitest; Python 3 pipeline (pymupdf, openpyxl, pydantic, pytest); Nebius Token Factory (OpenAI-compatible); ElevenLabs.

**Spec:** `CASE.md` (requirements, acceptance tests 1-12, demo flow), `docs/case/ARCHITECTURE.md`, `docs/case/FABLE_KICKOFF.md` (blocks B0-B7), `docs/case/LOVABLE_PROMPTS.md` (front prompts 1-8), `src/lib/contracts.ts` (types, source of truth).

## Global Constraints

Copied from `CLAUDE.md`; every task includes them.

- "No LLM writes a verdict or a justification." "Every answer sentence comes from `src/i18n` templates." Model down or invalid JSON → `fallbackUsed` → "information missing" + manual entry, never a guessed value.
- Engine (`src/engine/`): "no I/O, no `fetch`, no `process.env`, no `import.meta.env`, no hard-coded medical number". "Today" is a parameter; demo today = `2026-12-05`.
- Server code must be Worker-safe: "no `fs`, no `child_process`, no Puppeteer, no native modules; `fetch` only". It "never receives the patient's age, canton or history".
- Secrets: "No keys in `VITE_*` / `NEXT_PUBLIC_*`, in client code, in logs or in chat. Do not read `.env*`." Names: `NEBIUS_API_KEY`, `NEBIUS_MODEL`, `ELEVENLABS_API_KEY`.
- Nebius base URL `https://api.tokenfactory.nebius.com/v1/`, model `$NEBIUS_MODEL`, "NOT DeepSeek-R1". Not through `LOVABLE_API_KEY`.
- ElevenLabs: "read aloud the patient explainer (Part A) in DE and FR, the reviewed text exactly"; "No conversational agent that decides."
- Data pack: "never copy a file from `docs/case/data/` anywhere else"; "`src/` imports only `src/knowledge/knowledge.json`"; "booklet images never in `public/` nor imported".
- "Zero hard-coding on demo names, IDs or scenario titles." "No invented numbers or citations, anywhere."
- `src/lib/contracts.ts` changes only by the tech lead; `src/knowledge/schema.ts` mirrors it. UI imports only `src/lib/engine.ts`. "Never a silent fallback from a real verdict to a mock."
- DE + FR mandatory for every sentence; no "ß" (Swiss German).
- Git: merge commits only, no force push, rebase, squash or amend of pushed commits; never push while a Lovable prompt runs; commit `working <x>` every 15-30 min; stay in your lane's folders.
- Fresh docs: Context7 or the `researcher` subagent before writing SDK code. Non-trivial decision → new `D<n>` entry in `DECISIONS.md` (next free number: **D19**).
- Freeze **Sat 22:00**: after it, only demo-flow bug fixes, docs, video.

## Review Focus

Failure modes the spec implies that no existing test exercises. Each one has a test in the task named.

1. **Knowledge chunk not loaded yet** (published Worker, slow network): the first click calls `evaluateConsultation` before `knowledge.json` arrives and it throws "still loading". Expected: the screen waits with a loading state, then shows the real verdict; never a mock card and never an error page. → T01 (check on the URL), T11 (test).
2. **Vision model invents a plausible value** for an unreadable field and marks it high confidence. Expected: unreadable → `null` + `low`; any low-confidence or flagged line needs pharmacist confirmation before evaluation. → T05 (prompt + zod), T06 (test), T26 (hallucination count).
3. **Unseen booklet with an unknown brand** (the jury brings a booklet we have never seen; `brandMappings` is empty today). Expected: the line is kept, `antigens: []`, `needsPharmacistConfirmation: true`; never dropped, never guessed. → T06 (test).
4. **Vaccine with partial rules** after the per-vaccine switch (e.g. coverage rows exist, recommendation rows not yet approved). Expected: `information_missing` + where to check, never a firm `up_to_date` or `pharmacy_may_vaccinate`. → T11 (test).
5. **French free text with Swiss forms** ("67 ans", "dès 65 ans", "Neuchâtel" / "NE" / "2000 Neuchâtel", "rappel tétanos", "zona"). Expected: same chips as the German question. → T08 (test).

---

## 1. Status on `main` at 5cd8813 (Sat 08:40)

Measured: `bun run test` = **174/174 pass** (14 files). `knowledge.json`: 208 permissions, 108 conflicts, 26 cantons, **0 rules, 0 patient explainers, 0 brand mappings**.

| Area | Done | Not done |
|---|---|---|
| Screens (A) | `/`, `/consultation`, `/result`, `/booklet`, `/explain`, `/info/$vaccineId` built on the facade (Lovable prompts 1-6), DE/FR titles, QR, A4 print | `/how-it-works` is a placeholder (prompt 7); polish and states (prompt 8); `ConflictBanner` shows raw ids and English labels; read-aloud is a toast placeholder (`src/components/patient/voice.ts`); no live tablet check yet |
| Contracts & facade (tech lead) | `contracts.ts`, zod mirror checked both ways, facade with mock / hybrid / real backends, lazy `knowledge.json` | per-vaccine rule source (today: fixture used only while `rules` is empty); `ACTIVE` still `"hybrid"` |
| Engine (tech lead) | real for `influenza` + `dtp_booster`: 9 evaluators, 4 layers per card, conflicts, follow-ups by replay, refusals, booklet review → history | evaluators `exposure`, `interval`, `dose_count`, `product_transition`, `pregnancy_window`; raw booklet line → `InterpretedBookletEntry`; local question parser (`parse-local.ts`) |
| Server (tech lead) | nothing | `src/server/` and `src/routes/api/` do not exist: no `/api/ping`, no Nebius, no ElevenLabs. Lovable Secrets and the published URL: not checked from the repo |
| Pipeline 1 (kb lane) | deterministic part: PDF text, cantonal table, conflicts, verbatim validator, 117 pytest | rule rows for 8 vaccines (B2), review queue, Part A texts, pharmaSuisse cited from D04 in conflicts, update agent (B6), `kb:review`, `kb:apply` |
| Eval | `eval/run.ts` placeholder that measures nothing; `eval/demo-b2.ts` console demo | gold cases, booklet gold, runner (B7), D6 measurement |
| Pitch & submission | `defense/defense.tex` template | mentor answers, deck, script, video, defense PDF, ship check, submission |

Older docs to ignore: `docs/hack/PLATEFORME.md`, `KICKOFF.md`, the branch `claude/project-thread-rxgs0z` (`BACKEND_CHECKS.md`, a Python engine design from Friday, superseded by the TS engine).

## 2. Components and owners

Roles are those of `docs/hack/EQUIPE.md` and the lanes of `CLAUDE.md`.

| Component | Folder(s) | Owner | Tasks |
|---|---|---|---|
| Infra & publish | Lovable, `src/routes/api/ping.ts` | tech lead | T01, T04, T36 |
| Server functions | `src/server/`, `src/routes/api/` | tech lead | T04, T05, T08, T09 |
| Engine & facade | `src/engine/`, `src/lib/engine.ts`, `src/i18n/answers.ts` | tech lead | T06, T07, T08, T10, T11 |
| Knowledge base | `pipeline/`, `src/knowledge/knowledge.json` | kb lane (tech lead), rows approved by B | T12-T19, T21-T23 |
| Rule review (human) | `pipeline/review/` | B | T20 |
| Eval | `eval/` | cases B, runner tech lead | T24, T25, T26 |
| Front | `src/components/`, `src/routes/*.tsx`, `src/i18n/ui.ts`, `display.ts` | A | T02, T27, T28, T29 |
| Partner, pitch, submission | `docs/pitch/`, deck, video | C | T03, T31, T32, T33, T34, T37 |
| Proof | `DECISIONS.md`, `defense/` | B | T30, T35 |
| Checkpoints | — | tech lead | T38 |

## 3. Order and timeline (Europe/Zurich)

```
08:40-10:00  T01 publish + check   T02 banner (A)   T03 partner slot 1 (C)
10:00-15:00  T04 llm → T05 booklet server → T06 interpret + facade      (tech lead, back)
             T12 flu+dT rows → T13..T18 per vaccine (kb lane)   T10 evaluators → T11 switch
             T20 review (B, continuous)   T24 gold cases (B)   T27 how it works (A)
15:00        T38 CP3
15:00-19:00  T08 parser   T09 voice → T28 (A)   T19 Part A → T31 review (C)   T25 runner   T26 D6
16:00        T32 partner slot 2 (C)
19:00-21:30  T23 update agent   T29 polish (A)   T33 pitch (C)
21:30        T38 CP4          22:00 FREEZE
22:00-06:00  T34 video   T35 defense PDF
06:00-07:30  T36 ship check + ZIP   T37 submission (C, 07:30)
```

Critical path for the demo: T05 → T06 (booklet B2 read for real) and T12 → T11 (real cards, no MOCK badge) and T13/T14 (zoster and pneumococcal are on the Rochat demo card list).
If late, cut in this order (`FABLE_KICKOFF.md` §8): EN/IT · QR/PDF · LLM parser (T08 server part) · update agent beyond the demo test (T23) · one Nebius model only (T26) · CSV review instead of a review page (T21) · vaccines after zoster + pneumococcal (T15-T18 show "information missing, check D01 p.X") · voice (T09).
Never cut: sources on every card; "I don't know, check X"; "Show calculation" on ≥ 2 vaccines; DE/FR parity; doctor/medical-order cases; 0 safety errors in the eval.

---

## 4. Tasks

### T01 · Publish main and check the narrow demo on the Lovable URL
**Owner:** tech lead · **Milestone:** Sat 10:00 partner slot · **Labels:** area:infra, P0-demo · **Depends on:** —

**Why:** the night report (`docs/night-report-back.md` §3) says the published Worker was never checked: neither the lazy `knowledge` chunk nor the "still loading" case.

- [ ] Step 1: Lovable → Publish `main` (5cd8813 or later). Note the URL in this issue.
- [ ] Step 2: On the URL, at 1024×768, run the milestone flow of `FABLE_KICKOFF.md` §3: demo booklet B2 → confirm one entry → influenza + dT cards with source chips and "Show calculation" (dT trace: 07.09.2004 → age 45 → 20 years → 07.09.2024 → due) → change canton to VD: dT card changes and cites Rules 182 → switch to DE: same dates → `/explain` in FR → "Yellow fever?" → "I don't know, check healthytravel.ch".
- [ ] Step 3: Hard-reload `/consultation`, throttle to "Slow 3G" in DevTools, submit at once. Record what the screen shows (Review Focus 1).
- [ ] Step 4: DevTools → Network during a consultation without booklet: no request except static chunks. Console: 0 errors.
- [ ] Step 5: Post one screenshot per screen and the result of steps 3-4 as a comment; open a bug issue for each failure.

**Done when:** every step of the flow passes on the published URL, or each failure has its own issue.

### T02 · Conflict banner shows readable side names and translated labels
**Owner:** A · **Milestone:** Sat 10:00 partner slot · **Labels:** area:front, P0-demo · **Depends on:** —

**Context:** this is the wow moment of `CASE.md` (NE pneumococcal: cantonal arrêté "not on the list" vs pharmaSuisse "allowed"). Today `src/components/verdict/ConflictBanner.tsx` line 15 prints `entry.sourceId` and `entry.value` prints the English table label ("Allowed", "Not in cantonal list").

**Files:** Modify `src/components/verdict/ConflictBanner.tsx`, `src/i18n/display.ts` (labels). Test: `src/test/result.test.tsx`.

**Interfaces:** Consumes `AppliedConflict.valueLabels?: TemplateRef[]` (same index as `conflict.entries`) and `render(ref, lang)` from the facade. Produces nothing new.

- [ ] Step 1: Write the failing test `conflict banner names both sides in the UI language`: render the NE result for a 67-year-old asking about pneumococcal (mock or hybrid backend), lang `fr`; assert the banner contains `canton de Neuchâtel (NE)` and does not contain `NE|pneumococcal`, `Allowed` or `Not in cantonal list`; same in `de` with `Kanton Neuenburg (NE)`.
- [ ] Step 2: Run `bun run test src/test/result.test.tsx`: FAIL.
- [ ] Step 3: Replace `{entry.sourceId}` with `{valueLabels?.[i] ? render(valueLabels[i], lang) : entry.sourceId}`. Map `entry.value` through a new `display.ts` lookup keyed by `PermissionLabel` (`"Allowed" | "Not in cantonal list" | "Follow-up doses only"`) with DE and FR strings; unknown values render unchanged. This is a label translation only: no decision logic.
- [ ] Step 4: `bun run test`: all pass. `bun run build`: OK.
- [ ] Step 5: Commit `working conflict-banner-labels` and push to `main` (no Lovable prompt running).

### T03 · Partner slot 1 (10:00): demo and mentor answers
**Owner:** C (tech lead demos for 10 min) · **Milestone:** Sat 10:00 partner slot · **Labels:** area:pitch, P0-demo, needs-mentor · **Depends on:** T01

- [ ] Step 1: Before 09:45, print the 11 questions of `CASE.md` "Open questions for mentors"; ask first 1 (OKP date), 3 (booklet photo to cloud), 5 (follow-up doses only), 6 (tetanus), 7 (RSV ages), 8 (flu on 05.12), 10 (brand list, side-effect source).
- [ ] Step 2: During the slot, write each answer word for word with the name and role of who said it (ask consent before recording with ElevenLabs Scribe).
- [ ] Step 3: Post the answers as a comment here. B turns each into a `DECISIONS.md` entry (or updates D5, D9, D18) and section 6 "Partner quotes".
- [ ] Step 4: For each answer that changes a rule or a choice listed in `docs/night-report-back.md` §4, open an issue labelled `needs-mentor` → `area:kb` or `area:engine` and link it here.

**Done when:** every asked question has its answer recorded and linked follow-up issues exist.

### T04 · Nebius JSON wrapper and `/api/ping` smoke route
**Owner:** tech lead · **Milestone:** Sat 22:00 feature freeze · **Labels:** area:server, P0-demo · **Depends on:** —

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

### T05 · Booklet reader server function (Nebius vision transcribes, never interprets)
**Owner:** tech lead · **Milestone:** Sat 22:00 feature freeze · **Labels:** area:server, P0-demo · **Depends on:** T04

**Files:** Create `src/server/booklet.ts` (server function `readBookletPage`), `src/server/booklet-schema.ts` (zod for `BookletReading`, strict), `src/server/booklet.test.ts`, `src/routes/api/booklet.ts` (POST, for curl), `scripts/smoke-booklet.ts`.

**Interfaces:**
- Consumes `callNebiusJson` (T04), types `ReadBookletRequest`, `BookletReading`, `BookletLine` from `src/lib/contracts.ts`.
- Produces `readBookletPage(req: ReadBookletRequest): Promise<BookletReading>` (exactly one image per call; the client runs up to 4 in parallel). On fallback: `status: "timeout" | "error"`, `lines: []`, `model.fallbackUsed: true`.

- [ ] Step 1: Write the system prompt (English) with the rules of `FABLE_KICKOFF.md` B4 step 2, verbatim intent: transcribe rows exactly as written; unreadable characters `[?]`; uncertain field → `null` + `low`; give `dateReadingsRaw` alternatives when ambiguous; never infer, normalise or convert dates, never map brands, never compute; do not transcribe names, addresses or the personal-data box (only birth date, postcode, allergies, remarks); barcodes not read.
- [ ] Step 2: Failing tests with stubbed `callNebiusJson`: `rejects a reading with an unknown key` (zod strict → fallback); `keeps null fields as null`; `returns status timeout with no lines on fallback`; `request with 2 images is rejected` (one page per call).
- [ ] Step 3: Implement; `bun run test src/server/booklet.test.ts` PASS.
- [ ] Step 4: Smoke on the laptop only (images never leave `docs/case/data/` except to Nebius, never committed elsewhere): `bun run scripts/smoke-booklet.ts docs/case/data/03_Vaccination_booklets/B2_Rochat_p3-4.jpg` → prints lines; check by eye that B2's COVID entry in the flu section is read as written. Paste only counts and timing here (no patient data in the issue).
- [ ] Step 5: `bun run build`; commit `working booklet-server`.

### T06 · Booklet interpretation in the browser and real `readBooklet` in the facade
**Owner:** tech lead · **Milestone:** Sat 22:00 feature freeze · **Labels:** area:engine, P0-demo · **Depends on:** T05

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
- [ ] Step 5: `bun run test`, `bun run build`; commit `working booklet-real`; merge `worktree-back` into `main` (FABLE §6).

### T07 · Apply the mentor answers to the engine's provisional choices
**Owner:** tech lead · **Milestone:** Sat 22:00 feature freeze · **Labels:** area:engine, needs-mentor, P0-demo · **Depends on:** T03

**Context:** `docs/night-report-back.md` §4 lists 7 choices made at night without validation: "Follow-up doses only" → doctor (mentor Q5); unknown status → medical order for every vaccine (D03 p3); OKP evaluated at 2027-01-01 (Q1); flu window start encoded as 15.10 (Q8); medical-order layer only with an OKP indication or a referral; pregnancy and injury never asked unprompted; at most 3 replayed follow-ups.

- [ ] Step 1: For each choice, read the T03 answer. Unchanged → note "confirmed by <name>, <time>" in D18. Changed → write the failing engine test with the mentor's expected value first.
- [ ] Step 2: Change the rule row (kb lane) when the answer is a rule fact, the engine when it is a policy. No number in engine code.
- [ ] Step 3: `bun run test` + `bun run eval` (once T25 exists); update `CASE.md` "TO VERIFY" lines that are now answered. Commit `working mentor-answers`.

### T08 · Question parser: local first, Nebius fallback
**Owner:** tech lead · **Milestone:** Sat 22:00 feature freeze · **Labels:** area:engine, area:server, P1 · **Depends on:** T04

**Files:** Create `src/engine/parse-local.ts`, `src/engine/parse-local.test.ts`, `src/server/parse-question.ts`, `src/routes/api/parse.ts`. Modify `src/lib/engine.ts` (`parseQuestion`).

**Interfaces:**
- Produces `parseLocal(text: string, uiLang: Lang, kb: KnowledgeBase): ParsedQuestion` with `parser: "local"`, `model.provider: "none"`. Vaccine synonyms DE/FR come from `kb.glossary` or a list in `src/engine/parse-local.ts` that holds words only, no medical number.
- Produces server function `parseQuestionLlm(req: ParseQuestionRequest): Promise<ParsedQuestion>` with `parser: "llm"`.
- Facade `parseQuestion(text, lang)` (signature unchanged): local; if `confidence === "low"` or `unparsed.length > 0` → server; server fallback → return the local result (chips stay editable). The UI already says "do not type a name".

- [ ] Step 1: Failing tests: `GSK Q1 in German` ("Patient, 55 Jahre, möchte heute Grippe- und Gürtelrose-Impfung. Zusammen? Bezahlt? In meinem Kanton?") → `types` contains 10, 6, 3; `vaccines` = `["influenza","zoster"]`; `ageYears 55`; `canton null`. `same question in French` ("Patient de 55 ans, grippe et zona aujourd'hui. Ensemble ? Remboursé ? Dans mon canton ?") → same fields. `Swiss French forms` (Review Focus 5): "rappel tétanos, 67 ans, Neuchâtel" → `dtp_booster`, 67, `NE`; "2000 Neuchâtel" → `NE`. `brand question is refused` ("Quel vaccin de marque contre le zona ?") → `refusal.reason "brand_choice"`. `out of scope vaccine` ("Gelbfieber?") → `outOfScopeVaccineRaw` not null, `vaccines []`.
- [ ] Step 2: FAIL → implement → PASS.
- [ ] Step 3: Server part with stubbed `callNebiusJson`: output zod-validated against `ParsedQuestion`; fallback returns `status "error"`. `curl -X POST localhost:$PORT/api/parse -d '{"text":"…","uiLang":"fr"}'`.
- [ ] Step 4: `bun run test`, build; commit `working parser`.

### T09 · ElevenLabs read-aloud of Part A (reviewed text only)
**Owner:** tech lead · **Milestone:** Sat 22:00 feature freeze · **Labels:** area:server, sponsor:elevenlabs, P1 · **Depends on:** T04

**Context:** prize "Best Project Built with ElevenLabs". `CLAUDE.md`: TTS of the reviewed Part A text in DE and FR, key never in the client; keep test strings short.

**Files:** Create `src/server/voice.ts`, `src/routes/api/voice-token.ts` (or `src/routes/api/tts.ts`, per D20), `src/server/voice.test.ts`. Modify `src/lib/engine.ts` (new facade function), `DECISIONS.md` (D20: SDK/endpoint, model, voice per language, token vs server-streamed audio, measured time to first audio).

**Interfaces:**
- Produces facade `readAloud(vaccine: VaccineId, lang: MandatoryLang): Promise<{ ok: true; audio: Blob } | { ok: false }>`. The server receives only `vaccine` and `lang`, looks the text up in `knowledge.json` (`patientExplainers`), and speaks exactly `protectsAgainst + whyRecommended + nextStep` of that language. The client never sends free text to speak, so nothing but reviewed text can be voiced and no patient data reaches ElevenLabs.
- If D20 picks a client-side token instead, keep `VoiceTokenResponse` and still restrict the text to `patientExplainers`; record why.

- [ ] Step 1: `researcher` subagent: current ElevenLabs TTS docs (endpoint, multilingual model for DE and FR, streaming, single-use tokens). Write D20.
- [ ] Step 2: Failing tests (stubbed `fetch`): `speaks only the stored explainer text` (request body text equals the explainer fields joined); `rejects an unknown vaccine id` (400, no ElevenLabs call); `never returns the API key` (response headers and body contain no `xi-api-key`).
- [ ] Step 3: Implement → PASS. `curl` smoke with a short explainer; measure time to first byte; note it in D20.
- [ ] Step 4: Commit `working voice`; tell A that T28 is unblocked.

### T10 · Engine evaluators for the remaining rule types
**Owner:** tech lead · **Milestone:** Sat 22:00 feature freeze · **Labels:** area:engine, P0-demo · **Depends on:** —

**Context:** `src/engine/rules/` covers 9 of the 15 `RULE_TYPES`. The demo needs zoster (dose 2 at 2 months: `interval`, `dose_count`), pneumococcal (PCV vs PPV23: `product_transition`), TBE (`exposure`, `dose_count`), RSV maternal (`pregnancy_window`).

**Files:** Create `src/engine/rules/exposure.ts`, `interval.ts`, `dose-count.ts`, `product-transition.ts`, `pregnancy-window.ts`. Modify `src/engine/recommendation.ts` (dispatch), `src/engine/rules/rules.test.ts`, `src/i18n/answers.ts` (new step and reason templates, DE + FR), `src/engine/__fixtures__/test-kb.ts`.

**Interfaces:** each evaluator has the shape of the existing ones in `src/engine/rules/` (`{ applies, value, steps: CalculationStep[], citations }`), reading `ExposureRule`, `IntervalRule`, `DoseCountRule`, `ProductTransitionRule`, `PregnancyWindowRule` from `contracts.ts`. Rule parameters only; no number in code (the purity test scans for it).

- [ ] Step 1: Failing tests, one per evaluator, with fixture rows built in `test-kb.ts` (values from `CASE.md`): `interval: zoster dose 2 due 2 months after 2026-10-15` → next dose `2026-12-15`, status `not_yet_due` on `2026-12-05`; `dose_count: TBE 2 of 3 doses → catch_up_needed` (doses 2020-04-02, 2020-05-04); `exposure: TI resident asked about tick-area stays` (follow-up question emitted, answer "no" → `not_indicated`); `product_transition: PPV23 only does not count as PCV` (65+ → conjugate dose recommended); `pregnancy_window: outside the window → not_indicated`.
- [ ] Step 2: `bun run test src/engine/rules`: FAIL. Implement. PASS. `src/engine/purity.test.ts` PASS.
- [ ] Step 3: DE/FR parity test covers the new template keys. Commit `working engine-evaluators`.

### T11 · Per-vaccine rule source and automatic real/mock split
**Owner:** tech lead · **Milestone:** Sat 22:00 feature freeze · **Labels:** area:engine, P0-demo · **Depends on:** T10 (T12 to see real rows)

**Context:** today `mergeKnowledge` ignores the whole fixture as soon as `knowledge.json` has one rule (`docs/night-report-back.md` §5.3), and `REAL_VACCINES` is a hard-coded list.

**Files:** Modify `src/lib/engine.ts`, `src/lib/engine.test.ts`.

**Interfaces:**
- `mergeKnowledge(official, narrow)`: per vaccine, use official rules if `official.rules` has any row for that vaccine, else the fixture rows of that vaccine.
- Replace the constant with `realVaccines(kb: KnowledgeBase): VaccineId[]` = vaccines having at least one `recommendation`-layer rule. The hybrid backend answers those with the engine and the others with the mock card (MOCK badge stays). When all 8 are real, `knowledgeVersion` loses the `-mock` suffix and the badge disappears.
- While the knowledge chunk loads, the facade returns a pending state the UI can show (no throw reaching an error page). Coordinate the exact shape with A in the issue before coding; do not change other signatures.

- [ ] Step 1: Failing tests: `official zoster rows do not hide the influenza fixture rows`; `a vaccine with coverage rows only stays information_missing` (Review Focus 4: status `information_missing`, permission not `pharmacy_may_vaccinate`); `no mock card for a vaccine that has recommendation rows`; `evaluation before the chunk loads does not throw to the page` (Review Focus 1).
- [ ] Step 2: FAIL → implement → PASS; full `bun run test`.
- [ ] Step 3: Browser: Rochat flow shows no MOCK badge on real cards. Commit `working per-vaccine-switch`.

### T12 · Rule rows for influenza + dT into `knowledge.json`, with review queue
**Owner:** tech lead (kb lane) · **Milestone:** Sat 22:00 feature freeze · **Labels:** area:kb, P0-demo · **Depends on:** —

**Context:** `pipeline/navkb/build.py` does not read rule proposals yet. The 30 fixture rows of `eval/kb_min.py` (quotes already validated) are the starting set for these two vaccines.

**Files:** Create `pipeline/proposals/influenza.jsonl`, `pipeline/proposals/dtp_booster.jsonl`, `pipeline/navkb/proposals.py`, `pipeline/navkb/review_queue.py`, `pipeline/review/decisions.csv` (B fills), `pipeline/tests/test_proposals.py`. Modify `pipeline/navkb/candidate.py` (add rules), `pipeline/navkb/__main__.py`, `package.json` (no new script needed if `kb:build` covers it).

**Interfaces:**
- One JSONL line = one `Rule` (camelCase, `contracts.ts`), `reviewStatus "proposed"`. `kb:validate` turns valid rows into `validated`; rows whose id is `approve` in `pipeline/review/decisions.csv` (columns `id,decision,reviewedBy,comment`; decision ∈ `approve|reject|needs_mentor`) become `approved` with `reviewedBy`/`reviewedAt`.
- `kb:build` writes `pipeline/review/queue_<vaccine>.csv` (id, vaccine, type, layer, params, quote, doc, page, skeptic, decision, comment) for B.
- Only `validated` and `approved` rows go into `knowledge.json`; `rejected` never; `needs_mentor` kept with that status (engine shows the "not reviewed" badge).

- [ ] Step 1: Failing pytest: `proposal with altered quote fails validation with its id`; `approved decision sets reviewedBy`; `rejected row is not in knowledge.json`; `build is byte-identical twice`.
- [ ] Step 2: Port the 30 rows of `eval/kb_min.py` into the two JSONL files (same ids); add missing rows using the page pointers of `FABLE_KICKOFF.md` B2-narrow; one skeptic subagent per vaccine writes `pipeline/build/skeptic_<vaccine>.md`.
- [ ] Step 3: `bun run kb:build && bun run kb:test` green; `jq '[.rules[] | select(.vaccine=="influenza" or .vaccine=="dtp_booster") | .reviewStatus] | group_by(.) | map({(.[0]): length}) | add' src/knowledge/knowledge.json`.
- [ ] Step 4: `bun run test` still 100 % (engine now reads official rows for these two vaccines). Commit `working rules-flu-dt`; ping B for T20.

### T13 · Rule rows: zoster
**Owner:** tech lead (kb lane) · **Milestone:** Sat 22:00 feature freeze · **Labels:** area:kb, P0-demo · **Depends on:** T12, T10

**Where to look (re-check each page):** D01 p6-7 (note 17), p15, p24, p33-34, p43; D02 §4.17 p19 ("adjuvantierten Subunit-Impfstoff": name the type, never a brand); D03 p3-4.
**Acceptance values (`CASE.md`):** test 3 (B2, dose 1 2026-10-15 → dose 2 2026-12-15, `not_yet_due`, NE allowed min age 65, Rules 101); test 1 (55 y immunocompetent → not recommended before 65; immunodeficiency → medical order); test 11 (66 y immunocompetent in NE → recommended, allowed).

- [ ] Step 1: Extractor subagent writes `pipeline/proposals/zoster.jsonl` (rules of `FABLE_KICKOFF.md` B2 prompt: one fact per row, verbatim quotes ≤ 300 chars with page, adults 16+, layers recommendation / coverage (`validFrom 2027-01-01`) / medical_order / coadministration, no permission rows, interpretation → `needs_mentor` with the question in `notes`). New template keys → `src/i18n/answers.ts` (DE + FR) via the back lane.
- [ ] Step 2: Skeptic subagent → `pipeline/build/skeptic_zoster.md`; disagreements become `needs_mentor` or a fix, never a silent delete.
- [ ] Step 3: `bun run kb:build && bun run kb:test`; engine test for acceptance tests 3, 1 (zoster part) and 11 in DE and FR.
- [ ] Step 4: Commit `working rules-zoster`; queue ready for B (T20).

### T14 · Rule rows: pneumococcal
**Owner:** tech lead (kb lane) · **Milestone:** Sat 22:00 feature freeze · **Labels:** area:kb, P0-demo · **Depends on:** T12, T10
**Where to look:** D01 p2, p6-7 (note 16), p15-16, p18-19, p26-28, p33-34; D02 §4.8 p10-11 (`product_transition` PCV13/15/20/21/PPV23).
**Acceptance values:** test 4 (B2, 67, no PCV → 1 conjugate dose recommended; NE "Not in cantonal list" vs pharmaSuisse "Allowed" → `doctor_needed`, both passages); demo: canton ZH → `pharmacy_may_vaccinate` (Rules row 207).
Steps as T13 (proposals → skeptic → build/test → acceptance tests 4 + ZH flip in DE and FR → commit `working rules-pneumococcal`).

### T15 · Rule rows: COVID-19
**Owner:** tech lead (kb lane) · **Milestone:** Sat 22:00 feature freeze · **Labels:** area:kb, P1 · **Depends on:** T12, T10
**Where to look:** D01 p6, p16, p29-30, p32-34; D02 §4.16 p17-18; seeded conflict "COVID-19 preferred period" (D01 p16/p30 vs p29).
**Acceptance values:** demo card (B2, last dose 2025-11-03 + 6 months → due, D01 p30).
Steps as T13 (commit `working rules-covid19`).

### T16 · Rule rows: TBE
**Owner:** tech lead (kb lane) · **Milestone:** Sat 22:00 feature freeze · **Labels:** area:kb, P1 · **Depends on:** T12, T10
**Where to look:** D01 p22, p37; D02 §4.11 p14.
**Acceptance values:** test 2 (B1 "19/11.16": booster due under both readings, D01 p22); test 5 (B4: 2 doses 2020 → `catch_up_needed`; how to catch up not in D01 → say so); test 10 (TI: ask about stays north of the Alps).
Steps as T13 (commit `working rules-tbe`).

### T17 · Rule rows: RSV
**Owner:** tech lead (kb lane) · **Milestone:** Sat 22:00 feature freeze · **Labels:** area:kb, P1 · **Depends on:** T12, T10
**Where to look:** D01 p1-2, p9-10, p22, p29, p32, p34, p43; D05 p1, p4, p6-11; D02 §4.20 p21. Seeded conflict "RSV adult age bands" (D05 used, D01 shown; mentor question 7).
**Acceptance values:** test 7 (BE, 78 → recommended single dose, BE allowed Rules 33, not OKP-covered → "allowed here, not covered"; self-pay rules not in the pack: say so).
Steps as T13 (commit `working rules-rsv`).

### T18 · Rule rows: meningococcal
**Owner:** tech lead (kb lane) · **Milestone:** Sat 22:00 feature freeze · **Labels:** area:kb, P2-cut-first · **Depends on:** T12, T10
**Where to look:** D01 p6, p14, p16, p18-19, p25-26, p33-34, p37-39; D02 §4.9 p12, §4.10 p13 (adult = catch-up until the 20th birthday).
**Acceptance values:** test 6 (B5, MenB "1/2" 2026-09-12 → dose 2 due since 2026-10-12, before 2027-09-30; VD "Not in cantonal list" Rules 184 → `doctor_needed`).
Steps as T13 (commit `working rules-meningococcal`).

### T19 · Part A patient explainers (8 vaccines, DE + FR, draft)
**Owner:** tech lead (kb lane) · **Milestone:** Sat 22:00 feature freeze · **Labels:** area:kb, P0-demo · **Depends on:** T12

**Files:** Create `pipeline/patient_texts/<vaccine>.<de|fr>.md` (16 files), `pipeline/navkb/explainers.py`, test in `pipeline/tests/test_explainers.py`. Modify `pipeline/navkb/candidate.py`.

**Interfaces:** produces `knowledge.json.patientExplainers: PatientExplainer[]`, one per `VACCINE_IDS` entry, `status "draft"`, `reviewedBy null`. Each sentence has a citation into the pack (validated verbatim like rules). `sideEffects: null` unless the mentors name a citable source (mentor question 10). Short sentences, plain language, generic product types, no brand.

- [ ] Step 1: Failing pytest: `every vaccine has DE and FR text`; `every explainer citation passes the validator`; `no brand name from the booklets appears` (list: Shingrix, Boostrix, Revaxis, Pneumovax, Comirnaty, Spikevax, Vaxigrip, Efluelda, FSME-Immun, Encepur, Menveo, Bexsero); `sideEffects is null without a citation`.
- [ ] Step 2: Write texts (Rochat demo first: influenza, covid19, zoster, dtp_booster, pneumococcal), build, PASS.
- [ ] Step 3: Commit `working part-a-texts`; hand to C (T31) for review; after review, set `status "reviewed"`, `reviewedBy` = role.

### T20 · Human review of rule rows (approve / reject / needs_mentor)
**Owner:** B · **Milestone:** Sat 22:00 feature freeze · **Labels:** area:kb, human-review, P0-demo · **Depends on:** T12 (then each of T13-T18)

**Why:** only `approved` rows remove the "rule not yet reviewed" badge; Safety & feasibility (30 %) asks for traceable, reviewed rules.

- [ ] Step 1: For each `pipeline/review/queue_<vaccine>.csv`, open the cited PDF page (`docs/case/data/01_Official_documents/`), check that the quote is on that page and justifies every parameter.
- [ ] Step 2: Write one line per row in `pipeline/review/decisions.csv`: `id,decision,reviewedBy,comment` with `decision` ∈ `approve|reject|needs_mentor`, `reviewedBy` = `B`.
- [ ] Step 3: Order: influenza, dtp_booster, zoster, pneumococcal, covid19, tbe, rsv, meningococcal. Commit `working review-<vaccine>` after each vaccine; ping the kb lane to rebuild.
- [ ] Step 4: Count approved / rejected / needs_mentor per vaccine and give the numbers to the D2 / D7 entries ("rules reviewed / rejected: TO MEASURE").

### T21 · `kb:review` local review page (optional)
**Owner:** tech lead (kb lane) · **Milestone:** Sat 22:00 feature freeze · **Labels:** area:kb, P2-cut-first · **Depends on:** T12
Only if T20 is slow with CSV. `pipeline/navkb/review.py` (`bun run kb:review`, `http.server` on `127.0.0.1:8765`): rendered PDF page (pymupdf) with the quote highlighted, params, skeptic note, approve / reject / needs_mentor buttons writing `pipeline/review/decisions.csv`. Test: one pytest that posts a decision and reads it back. Commit `working kb-review`.

### T22 · Cite the pharmaSuisse side of conflicts from D04 in the pipeline
**Owner:** tech lead (kb lane) · **Milestone:** Sat 22:00 feature freeze · **Labels:** area:kb, P2-cut-first · **Depends on:** —
**Context:** `docs/night-report-back.md` defect 3: the engine works around it in `src/engine/conflicts.ts`. Fix at the source in `pipeline/navkb/conflicts.py` (D04 page 1 legend, verbatim), rebuild, then remove the workaround and keep the engine test that checks the D04 citation. Commit `working conflicts-d04`.

### T23 · Update agent: propose a diff, a human applies
**Owner:** tech lead (kb lane) · **Milestone:** Sat 22:00 feature freeze · **Labels:** area:kb, P1 · **Depends on:** T12, T25

**Why:** judges ask how the tool "still works when a fact changes" and "how it would be kept up to date" (D8).

**Files:** Create `pipeline/navkb/update.py`, `.claude/skills/kb-update/SKILL.md`, `pipeline/tests/test_update.py`. Modify `package.json` (`kb:apply`).

**Interfaces:** `python -m navkb update --doc <DocId> --file <path>` → `pipeline/updates/<date>-<doc>/PROPOSAL.md` + `proposal.json` (`UpdateProposal`) + `candidate/knowledge.json`; `bun run kb:apply <folder>` (human only) writes `knowledge.json`, bumps `knowledgeVersion`, appends a `changeLog` entry (DE + FR summary, `approvedBy`), refuses if the candidate's tests are red. Never touches files in `docs/case/data/`.

- [ ] Step 1: Failing pytest `demo update flips NE pneumococcal`: copy the cantonal table to `pipeline/build/`, set NE|Pneumococcal to "Allowed" in the copy, run update → proposal removes the NE pneumococcal conflict; the original xlsx sha256 is unchanged; `knowledge.json` unchanged until `kb:apply`.
- [ ] Step 2: FAIL → implement → PASS.
- [ ] Step 3: Commit `working update-agent`; add the demo command to `DECISIONS.md` D8.

### T24 · Gold consultation cases for the 12 acceptance tests
**Owner:** B · **Milestone:** Sat 22:00 feature freeze · **Labels:** area:eval, P0-demo · **Depends on:** —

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
- [ ] Step 2: `bunx tsc --noEmit` on a tiny loader, or `bun run eval` once T25 lands: 0 unreadable cases.
- [ ] Step 3: Commit `working eval-cases`.

### T25 · Eval runner (`bun run eval`)
**Owner:** tech lead · **Milestone:** Sat 22:00 feature freeze · **Labels:** area:eval, P0-demo · **Depends on:** T24

**Files:** Replace `eval/run.ts`; create `eval/run.test.ts`; output `eval/out/report.json`, `eval/out/report.md` (gitignored or committed: decide in the issue).

**Interfaces:** reads `eval/cases/*.json` and optional `KB_PATH`; evaluates each case once through `src/engine` with `today`; renders every `TemplateRef` in DE and FR. Reports: accuracy per field and per vaccine; **safety errors** (expected `doctor_needed` / `medical_order_needed` / `unknown` / `information_missing`, got `pharmacy_may_vaccinate` or a firm status), each listed, target 0; DE/FR parity (dates, numbers, doc ids, pages identical); latency p50/p95 over 100 runs. Exit code 1 if any safety error. Writes `testScore` input for the next `kb:build`.

- [ ] Step 1: Failing test `a safety error makes the run exit 1` with a synthetic case.
- [ ] Step 2: FAIL → implement → PASS. `bun run eval` → `cat eval/out/report.md`.
- [ ] Step 3: Put the numbers in `DECISIONS.md` (measurement log: command + N). Commit `working eval`.

### T26 · Booklet gold and vision model measurement (D6)
**Owner:** B (gold) + tech lead (measurement) · **Milestone:** Sat 22:00 feature freeze · **Labels:** area:eval, sponsor:nebius, P1 · **Depends on:** T05

**Files:** Create `eval/gold/booklets/<B1..B5>.json` (from `docs/case/DATA_MAP.md` §6, one object per entry with the fields of `BookletLine`; `eval/gold` is excluded from any public copy), `eval/booklets.ts`, output `eval/out/booklets.json`.
- [ ] Step 1 (B): transcribe the gold for the 68 entries; unreadable in the photo → `null`.
- [ ] Step 2 (tech lead): `bun eval/booklets.ts` over the 12 images with 2-3 Nebius vision models (`GET /v1/models`; B's key), long edge 1600 vs 2400: exact match date / product / lot / doseNote, hallucinations (non-null where gold is null), recall of entries to confirm (B1-12, B4-13), valid JSON %, p50/p95 latency.
- [ ] Step 3: Fill the D6 table in `DECISIONS.md`; set `NEBIUS_MODEL` to the winner. Commit `working eval-booklets`.

### T27 · "How it works" page (Lovable prompt 7)
**Owner:** A · **Milestone:** Sat 22:00 feature freeze · **Labels:** area:front, P1 · **Depends on:** T12 (rules to show; works with 0 rules)
Run `docs/case/LOVABLE_PROMPTS.md` prompt 7 as written (data from `getKnowledgeBase()` and `describeRule(rule)`, display only; `testScore null` → "Not measured yet", never a placeholder number). Definition of done from the prompt: D01-D05 + T01 with version and date; filter "Zona"; search "20 Jahre" finds the dT rule; NE and tetanus conflicts shown; direct link works. Add a test in `src/test/` for the "Not measured yet" case. Commit `working how-it-works`.

### T28 · Wire the read-aloud button to the facade
**Owner:** A · **Milestone:** Sat 22:00 feature freeze · **Labels:** area:front, sponsor:elevenlabs, P1 · **Depends on:** T09
Replace `voicePlaceholder` in `src/components/patient/voice.ts` with a call to `readAloud(vaccine, lang)` from `src/lib/engine.ts`; play the returned `Blob` with an `<audio>` element; button shows loading, stop, and on `{ ok: false }` a toast "read-aloud unavailable" (DE + FR in `src/i18n/ui.ts`). Test in `src/test/patient.test.tsx`: `read-aloud sends only vaccine and language` (spy on the facade). Commit `working read-aloud`.

### T29 · Polish, states and live tablet check (Lovable prompt 8)
**Owner:** A · **Milestone:** Sat 22:00 feature freeze · **Labels:** area:front, P1 · **Depends on:** T06, T11
Run prompt 8 as written (no data-flow change). Then, on a real tablet or a real browser (the Lovable sandbox could not launch one): 1024×768 and 768×1024 on every route, rear-camera capture of a booklet page, console empty, no horizontal scroll, FR everywhere with no German or English left. Post screenshots. Commit `working polish`.

### T30 · Keep `DECISIONS.md` and the measurement log current
**Owner:** B · **Milestone:** Sat 22:00 feature freeze · **Labels:** area:docs · **Depends on:** —
Every ~2 h, 5-minute interview of the tech lead (`docs/hack/EQUIPE.md` §3.4): "what did you decide, which alternatives, which number?" Append `D<n>` entries (next free: D19; T04 takes D19, T09 takes D20, so start at D21 for others) and fill the §3 measurement log with command + N. Fill §5 "Real vs simulated in the demo" before the freeze. Never write a number nobody measured.

### T31 · French and canton review of templates and Part A
**Owner:** C · **Milestone:** Sat 22:00 feature freeze · **Labels:** area:pitch, human-review, P1 · **Depends on:** T19
C does not code: post corrections as a comment, the tech lead applies them. Read (1) the 26 canton names and prepositions in `src/i18n/cantons.ts` ("not from the pack, to be read by C"), (2) the French of `src/i18n/answers.ts` on the Rochat flow screens, (3) the 8 Part A texts in FR and DE (plain language, neutral, no brand). Output: a table `file | current | proposed | why`.

### T32 · Partner slot 2 (16:00): timed full demo
**Owner:** C · **Milestone:** Sat 22:00 feature freeze · **Labels:** area:pitch, needs-mentor · **Depends on:** T06, T11, T13, T14
Run the `CASE.md` demo flow with a stopwatch (target < 30 s pharmacist time); ask the open mentor questions not answered at 10:00; record answers as in T03.

### T33 · Pitch deck, 3- and 5-minute scripts, ElevenLabs write-up
**Owner:** C · **Milestone:** Sat 22:00 feature freeze · **Labels:** area:pitch · **Depends on:** T25 (numbers)
Use the `demo-scripter` agent (tech lead runs it Saturday evening) for the base. Every number comes from `DECISIONS.md` or `eval/out/report.md`; "TO MEASURE" items are never quoted. Files in `docs/pitch/`.

### T34 · Demo video (2-3 min) and backup clips
**Owner:** A + C · **Milestone:** Sun 07:30 submission · **Labels:** area:pitch · **Depends on:** freeze
Record the frozen demo flow on the published URL; voice-over generated with C's ElevenLabs account; numbered backup clips on A's laptop.

### T35 · Technical defense PDF
**Owner:** B · **Milestone:** Sun 07:30 submission · **Labels:** area:docs · **Depends on:** T25, T26
`/technical-defense build` at 22:15; numbers only from `DECISIONS.md` and `eval/out/report.json`; zero `\fillin` left; same numbers as the deck.

### T36 · Ship check, filtered public copy and ZIP
**Owner:** tech lead · **Milestone:** Sun 07:30 submission · **Labels:** area:infra · **Depends on:** freeze
Sat 23:00 and Sun 06:00: `/ship-check`. Public copy and ZIP without `docs/case`, `eval/gold`, `pipeline/build` and without history (`FABLE_KICKOFF.md` §7 commands); `unzip -l submission.zip | grep -c "docs/case"` = 0; grep the copy for the five booklet surnames. Final Publish; check the URL once more.

### T37 · Submission on app.hackleague.org (Sun 07:30)
**Owner:** C · **Milestone:** Sun 07:30 submission · **Labels:** area:pitch · **Depends on:** T34, T35, T36
Title, description, GitHub link (filtered public repo), demo video, ZIP, 16:9 thumbnail. Screenshot of the confirmation in this issue. Deadline 08:00.

### T38 · Checkpoints CP3 (15:00) and CP4 (21:30)
**Owner:** tech lead · **Milestone:** Sat 22:00 feature freeze · **Labels:** area:infra · **Depends on:** —
CP3: `reviewer` subagent on 20 random approved rules (PDF page read, quote justifies each parameter) + the 7 triggers of D03 p3-4 vs the engine. CP4: the 10 checks of `FABLE_KICKOFF.md` §5 CP1 + `bun run eval` (0 safety errors); only fixes under 2 h. Post findings here; each blocker becomes an issue.
