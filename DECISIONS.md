# DECISIONS.md: decision log (to fill in live during the hack)

> Rule: **every decision that would earn a "why?" from the jury gets an entry here, at the moment it is made**, with the number that justifies it.
> The final technical defense is assembled from this file. If a number is missing here, it will not appear in the PDF.
> The agents (Claude) also append to it: see the rule in the project's CLAUDE.md.
> `<hh:mm>` = to fill. "TO MEASURE" / "TO FILL" / "TO VERIFY" = no number or confirmation yet: never quote it in the pitch or the defense.

---

## 0. Case facts

- **Partner / case**: GSK, "The Trusted Vaccine Navigator" (START Hack League Zurich 2026). Mentors (case_definition): Caroline Köstinger (Adult Vx Partnership Manager), Tobias Sunderer (Business Unit Director Vaccines, GSK).
- **Persona**: Camille, pharmacist in Neuchâtel (NE), works in French; patient Mr Rochat, 67, brings booklet B2 (French form).
- **Problem in one sentence**: at the counter the pharmacist must decide in seconds whether a person is due, for which vaccine, and whether the pharmacy may give it in this canton, while the answer is spread across the Swiss vaccination plan, federal insurance rules, 26 cantonal rules and a handwritten booklet (case_definition, Introduction).
- **Judging criteria and weights** (slide 13): Accuracy & sourcing 40% · Safety & feasibility 30% · Pharmacist usability 20% · Creativity 10%. "Accuracy and safety carry 70% of the score". The case page calls them "Guidance to aim for. These are not scored individually."
- **Sample questions** (= acceptance tests): (1) "Patient, 55 years old, wants flu and shingles vaccines today. Allowed together? Covered? Can I give it in my canton?" (2) "Booklet: a patient brings a paper vaccination booklet. The pharmacist scans it, confirms one unclear entry and gets the status: what is up to date, which boosters are due and when." (slide 10). Final live test: "2–3 pharmacist questions and one booklet, then changes one fact or switches to French" (slide 14). Full list: CASE.md.
- **Baseline**: reads several long documents and a paper booklet by hand (slide 7: "Long documents are slow to search, and paper booklets are hard to read"). Context number: "in winter 2023/24, only 37% of people aged 65+" were vaccinated against the flu (case_definition). Time per consultation today: TO MEASURE (ask the mentors at the Sat 10:00 slot).
- **The obvious solution**: a RAG chatbot over the PDFs plus a vision LLM that writes the verdict. The case says "Plain RAG on PDFs is not enough". We do: verified rule rows + deterministic in-browser engine + hand-written DE/FR templates + visible conflicts.

## 1. Central idea (one sentence)

- The language model only reads handwriting and parses questions; every verdict, date and sentence comes from rules extracted offline with verbatim-checked quotes, computed by a deterministic engine in the pharmacist's browser, identically in German and French.

## 2. Decisions

<!-- Template: copy this block for each new decision. Keep the numbering: D10, D11...

### D<n> — <short title> (<day hh:mm>, <who>)
- **Question**:
- **Options tested**:

  | Option | Measure 1 | Measure 2 | Verdict |
  |---|---|---|---|
  | A |  |  |  |
  | B |  |  |  |

- **Decision**:
- **Why (with the number)**:
- **Watch out** (the trap avoided: hallucination, hard-coding, key on the client side, unknown data...):
- **Analogy** for a non-technical juror:
- **Code**: `path/file.ts:L10-L25`
- **Partner quote** (if any):
-->

### D1 — Case choice: GSK Trusted Vaccine Navigator (Fri <hh:mm>, team)
- **Question**: which case do we take?
- **Options tested**: GSK (full data pack: 5 official PDFs, 208-row cantonal table, 5 booklets; 70% of the score on accuracy + safety, slide 13) vs the other cases (TO FILL from our Friday notes).
- **Decision**: GSK.
- **Why (with the number)**: 70% of the score rewards correct, sourced answers, which a deterministic rules engine can deliver and prove. Second opinion: TO FILL (link the file if it exists).
- **Watch out**: scope explosion (3 parts × 8 vaccines × 26 cantons × 2 languages). Mitigation: complete-but-narrow milestone at Sat 10:00.
- **Analogy**: we picked the exam where showing your work earns most of the marks.
- **Code**: n/a · **Partner quote**: —

### D2 — Two pipelines: offline knowledge build, online app (Fri <hh:mm>, tech lead)
- **Question**: where do the rules come from, and when?
- **Options tested**:

  | Option | Every answer traceable to a verbatim passage? | Risk of a wrong rule at the counter | Verdict |
  |---|---|---|---|
  | A. RAG at query time | no | high (the model can invent an interval) | rejected |
  | B. Hand-coded rules only | yes | low, but slow, no update story | partial |
  | C. Pipeline 1 offline (Python extract → Claude Code subagents propose rule rows → validator → conflict detector → human review → knowledge.json) + pipeline 2 app | yes | low; every row reviewed | chosen |

- **Decision**: C. The cantonal Excel is parsed by Python with no model (208 rows); subagents only propose rule rows from D01/D02/D03/D05 text, at build time, with no external API.
- **Why (with the number)**: rules reviewed / rejected by the validator: TO MEASURE. The case requires "Explicit rules ... not left to a language model to guess".
- **Watch out**: a plausible but unsourced rule; the Overview sheet is formulas (parse Rules).
- **Analogy**: the rule book is written and proof-read before the shop opens; at the counter we only look things up.
- **Code**: `pipeline/navkb/`, `src/knowledge/knowledge.json` · **Partner quote**: —

### D3 — Rules engine runs in the browser (Fri <hh:mm>, tech lead)
- **Question**: where is the patient's situation evaluated?
- **Options tested**: server function (age, canton, conditions, history leave the device; latency TO MEASURE) → rejected; pure TS engine in the browser reading a static knowledge.json (nothing leaves the device; latency TO MEASURE, target < 50 ms) → chosen.
- **Decision**: `src/engine/` is pure TypeScript with no I/O; the UI calls it through `src/lib/engine.ts`; the server only handles the booklet photo, question parsing fallback and the voice token.
- **Why (with the number)**: guardrail 6 "nothing is stored, nothing leaves the device" (slide 11); engine latency TO MEASURE.
- **Watch out**: the booklet photo still goes to a cloud vision model: open mentor question; name and address are transcribed for prefill since D20 (memory only, never stored or logged).
- **Analogy**: the calculator is in the pharmacist's pocket, not in the cloud.
- **Code**: `src/engine/`, `src/lib/contracts.ts` (`PatientInput`, `ConsultationResult`) · **Partner quote**: —

### D4 — Answers from hand-written templates, not from an LLM (Fri <hh:mm>, tech lead + C)
- **Question**: who writes the sentences the pharmacist and the patient read?
- **Options tested**: LLM writes the explanation (DE/FR drift, can invent a fact) → rejected; one TS function per sentence, DE + FR mandatory by type, EN/IT optional → chosen.
- **Decision**: the engine returns `TemplateRef { key, params }`; `src/i18n/answers.ts` renders them (`render(ref, lang)`). Swiss formats, canton prepositions, plurals, glossary from official documents. Part A texts drafted at pipeline-1 time and reviewed.
- **Why (with the number)**: "the same correct answer in German and French" is a must-have; DE/FR parity test result: TO MEASURE.
- **Watch out**: no official French document in the pack (French terms validated by C + mentors); side effects for Part A have no source in D01–D05.
- **Analogy**: a bilingual form with pre-printed sentences: only the blanks change.
- **Code**: `src/i18n/answers.ts` · **Partner quote**: —

### D5 — Conflicts: most restrictive answer, both passages shown (Fri <hh:mm>, tech lead + B)
- **Question**: what does the tool answer when sources disagree?
- **Options tested**: pick the newest source (silent choice, medium risk) → rejected as a general rule; most restrictive answer + both passages + where to check → chosen.
- **Decision**: model vs document → document (00_README; metadata Notes row 6). Different questions (recommended / covered / allowed here) → not a conflict, three fields. Same question (canton + vaccine + field, canton vs federal, DE vs FR) → most restrictive. Booklet vs memory → booklet; OCR vs pharmacist → pharmacist.
- **Why (with the number)**: detected without a model in the cantonal table: 2 status rows (NE pneumococcal, meningococcal: Rules 103-104), 1 age row (NE zoster: Rules 101), plus 58 "pharmaSuisse only" weak-evidence rows. "A wrong answer is worse than no answer" (case_definition).
- **Watch out**: RSV adult age bands (D01 p1 vs D05): D05 used, D01 shown (TO VERIFY with mentors). Tetanus after injury (D02 p4 vs D03 p4): medical order (stricter).
- **Analogy**: when two road signs disagree, you take the lower speed limit and tell the driver why.
- **Code**: `pipeline/navkb/conflicts.py`, `Conflict` / `AppliedConflict` in `src/lib/contracts.ts` · **Partner quote**: —

### D6 — Vision model for the booklet reader: Nebius vs Gemini (Sat <hh:mm>, tech lead + B)
- **Question**: which vision model transcribes the booklets best into strict JSON?
- **Options tested** (12 images, 5 booklets, 68 entries, gold = `eval/gold/booklets/`, from `docs/case/DATA_MAP.md` §6):

  | Option | Date exact (/68) | Product exact (/68) | Hard entries flagged (B1-12, B4-13) | Valid JSON | p50 latency | Verdict |
  |---|---|---|---|---|---|---|
  | Nebius vision model (TO FILL) | TO MEASURE | TO MEASURE | TO MEASURE | TO MEASURE | TO MEASURE | TO DECIDE |
  | Gemini (TO FILL, only if key exists) | TO MEASURE | TO MEASURE | TO MEASURE | TO MEASURE | TO MEASURE | TO DECIDE |

- **Decision**: TO DECIDE after measurement. Default = Nebius (sponsor).
- **Watch out**: transcribe, not interpret; unreadable → null; low confidence reported. 20 s timeout, one retry, then "information missing".
- **Analogy**: two typists on the same pages; we keep the one who makes fewer mistakes and admits when they cannot read.
- **Code**: `src/server/booklet.ts`, `eval/booklets.ts` · **Partner quote**: —

### D7 — knowledge.json with verbatim-quote validation (Fri <hh:mm>, tech lead)
- **Question**: how do we prove every rule comes from an official passage?
- **Options tested**: trust the model's citation → rejected; validator: quote verbatim on the cited page (only NFKC, soft hyphens, whitespace, line-break hyphenation, typographic quotes normalised) + every number in params appears in the quote + type, canton code, date checks → chosen.
- **Decision**: only rows that pass the validator and a human review drive verdicts; versioned `knowledge.json` with a change-log entry.
- **Why (with the number)**: proposals rejected by the validator: TO MEASURE.
- **Watch out**: typos are quoted as printed (D01 p43 "inaktivier-ten Lebendimpfstoffen", D01 note 18 "≥ -75-Jährigen").
- **Analogy**: a quotation is accepted only if you can put your finger on it in the original.
- **Code**: `pipeline/navkb/validate.py` · **Partner quote**: —

### D8 — Update agent proposes, a human approves (Sat <hh:mm>, tech lead)
- **Question**: how does the tool stay correct when a source changes?
- **Options tested**: auto-update → rejected; agent detects the change, proposes a rule diff, reruns the tests; a human approves → chosen.
- **Decision**: `UpdateProposal` (diff + tests before/after) → `bun run kb:apply` by a human → new `knowledgeVersion` + change log on "How it works".
- **Why (with the number)**: the judges ask how the tool "still works when a fact changes" and "how it would be kept up to date" (case_definition). Demo test result: TO MEASURE.
- **Analogy**: a new law arrives; the assistant prepares the amended page, the pharmacist in charge signs it.
- **Code**: `pipeline/navkb/update.py`, `UpdateProposal` in `src/lib/contracts.ts` · **Partner quote**: —

### D9 — Verdict statuses and permission precedence (Fri <hh:mm>, tech lead) — TO CONFIRM
- **Question**: are the case's 5 statuses enough?
- **Decision**: 5 case statuses + `not_indicated` (no recommendation applies, e.g. healthy 55-year-old and flu: D01 p25) + `not_yet_due` (e.g. second zoster dose of B2 on 15.12.2026, D01 p15). Permission precedence: doctor_needed > medical_order_needed > unknown > pharmacy_follow_up_only > pharmacy_may_vaccinate.
- **Why**: without them, "which vaccines for this person?" and a dose scheduled in 10 days have no honest status.
- **Code**: `VerdictStatus`, `PermissionVerdict` in `src/lib/contracts.ts` · **Partner quote**: —

### D10 — Locally served interface fonts (Sat 02:48, front end)
- **Question**: how to provide IBM Plex typography without runtime third-party requests or changes to the protected dependency manifest?
- **Alternatives**: remote font stylesheet (external request); new font dependency (manifest change); locally served licensed WOFF2 files.
- **Decision**: serve IBM Plex Sans and IBM Plex Mono from the app, with their licences; use shared font tokens and an outlined favicon.
- **Measured**: 10 Latin/Latin Extended WOFF2 files, 176,284 bytes in total. Browser verification loaded the font files only from the app origin; returned HTTP 200 or cached 304.
- **Watch out**: these are interface fonts only; no medical rule, verdict, route or persistence change.

### D11 — Contracts first: zod mirror checked both ways, mock facade behind fixed signatures (Sat 02:55, tech lead)
- **Question**: how do the front end, the pipeline and the engine build in parallel without drifting apart, and how do we stop a wrong `knowledge.json` at the door?
- **Alternatives**: zod schemas as the source of truth and types inferred from them (the front end would depend on zod); TS types only (nothing checks the JSON at run time); TS types as the source (`src/lib/contracts.ts`) + a zod mirror annotated `z.ZodType<KnowledgeBase>` → chosen, with one addition: the annotation alone accepts a schema with a missing optional key, so a compile-time check compares the schema output and the type in both directions.
- **Decision**: `src/knowledge/schema.ts` (strict objects, discriminated union on `type` for the 15 rule types) is the gate for `knowledge.json`. The UI imports only `src/lib/engine.ts`; today it returns typed mocks (`knowledgeVersion` "0.1.0-mock", MOCK badge), in B5 the real engine replaces the backend object without changing a signature. An unknown template key throws in tests and renders "information missing" in production.
- **Measured**: 35/35 PDF quotes used by the mocks found verbatim on the cited page (text extraction; pages also read). 43/43 vitest tests pass (`bun run test`), including: every `TemplateRef` of the mocks renders in DE and FR with the same dates. A throwaway probe confirmed the two-way check rejects `.optional()` vs `x?:`, a missing enum member and a missing key.
- **Watch out**: mocks are not validated answers; they react only to canton (NE, ZH), cantonal minimum age, immunodeficiency and the confirmed booklet date.
- **Code**: `src/knowledge/schema.ts`, `src/lib/engine.ts`, `src/mocks/`, `src/i18n/answers.ts`

### D12 — Consultation presentation uses the delivered facade (Sat 03:13, front end)
- **Question**: how to connect consultation inputs and the result screen while keeping the engine lane protected?
- **Alternatives**: create UI-owned scenario logic (rejected); import mocks directly (rejected); inject only the operations exported by `src/lib/engine.ts` into the consultation presentation (chosen).
- **Decision**: the consultation stores inputs and the facade-produced result in React memory; the result page displays stored verdicts, dates, reasons and calculations, rendering answer references through the facade. Form validation checks syntax and the requested 0–120 input range only, never computes age or verdicts. Mock output is visibly labelled.
- **Measured**: 56/56 tests passed, including 13 consultation tests; seven content URLs returned HTTP 200 with page-specific metadata. Tests cover example 1 in DE/FR, unknown answers, editing, chip removal, refusal without partial prefill, retry, language switching during parsing, age zero and limits, birth-date syntax, result failure, and private navigation.
- **Watch out**: live tablet screenshots and browser console checks remain unverified: Playwright could not launch because the sandbox's preset executable is missing. The facade remains mock-backed, not clinically validated.

### D13 — Result presentation preserves the deterministic boundary (front end)
- **Question**: how to show conflicting sources and let pharmacists edit facts without introducing UI medical logic?
- **Alternatives**: UI-authored verdicts or copied source summaries (rejected); render the stored facade output, show full citation payloads in popovers, and re-evaluate sheet edits through the facade (chosen).
- **Decision**: requested flags only partition the engine order; status/permission code comparisons alone drive changed feedback. The four specified patient-sheet statuses determine selection defaults, while fact edits preserve intentional selections. Previously exported follow-up questions remain in React memory so answered questions can be edited. The shell updates browser titles from the UI language; every leaf keeps distinct initial head metadata. Doctor banners use the explicitly requested purple safety token and conflict banners use amber.
- **Measured**: 73/73 tests passed (17 result-specific tests). All seven content URLs returned HTTP 200 with distinct page titles. Focused UI tests cover the exact age-67 NE question, ZH sheet reevaluation with changed feedback, checkbox selection, source passage integrity across DE/FR, popover Escape dismissal, language-aware browser titles, refusal and private navigation.
- **Watch out**: these are mock-backed results, not clinically validated answers. Live tablet layout, screenshots and console checks remain blocked because the sandbox’s preset Chromium executable is missing; no substitute browser was installed.

### D14 — Booklet pharmacist review stays data entry (front end)
- **Question**: how to handle ambiguous handwriting and corrections without duplicating medical interpretation in the UI?
- **Alternatives**: UI vaccine/antigen mapping and status computation (rejected); immutable review patches with explicit antigen data entry, then facade evaluation (chosen).
- **Decision**: raw reading is preserved, confirmation/correction/unreadable are entered in AppState memory, engine-flagged pending rows block computation, and the facade alone applies corrections to history and returns statuses. The UI bounds a reading attempt at 20 seconds and ignores cancelled or timed-out responses. Demo SVG pages are fictional and anonymous. A head observer keeps the language-aware title authoritative when route HeadContent writes its initial title later.
- **Measured**: 89/89 tests passed, including 15 booklet tests and one all-route title regression test. B1 ambiguous dates 19.01.2016 and 19.11.2016 both return the facade's TBE booster-due status; the correction → FR result card flow was exercised in the rendered test UI. Seven content URLs and five fictional SVG paths returned HTTP 200; preview build OK.
- **Watch out**: reading is currently mock-backed, not actual photo recognition. The facade has no cancellation signal, so Cancel discards the response rather than aborting underlying work. Live tablet layout and physical rear-camera behavior remain unverified because the preset browser executable is missing.

### D15 — Preserve booklet provenance when answering result questions
- **Alternatives**: use consultation evaluation for every edit (rejected); select the facade operation using fromBookletId and require its matching memory-only review (chosen).
- **Decision**: open questions reuse FollowUpRow and applyAnswer; both result questions and fact-sheet edits preserve booklet evaluation and corrections. Missing reviews produce a neutral failure rather than a silent fallback. When no card is requested, all cards remain visible in engine order.
- **Measured**: 95/95 full-suite tests passed, including B1 correction to 19.11.2016 → eight visible cards → follow-up answer → booklet reevaluation preserving the correction and TBE booster-due status. Consultation answers retain changed-card feedback; missing/mismatched reviews cannot fall back. Preview build OK. Live crop dimensions and tablet layouts remain unverified because the preset Chromium executable is missing.

### D16 — Patient sheet and anonymous QR content share unchanged facade texts
- **Alternatives**: rewrite or generate missing patient explanations (rejected); display the facade's LocalizedText fields verbatim, including their draft status (chosen).
- **Decision**: the patient sheet has an in-memory local language choice and displays only stored next-dose dates. Its QR code encodes vaccine ID and language only; the public page never reads patient facts. Read-aloud forwards unchanged sentences to a toast-only callback with an ElevenLabs TODO. A4 CSS hides controls and draft badges without editing supplied text.
- **Measured**: 105/105 full-suite tests pass, including 10 patient-flow tests and the language-title regression: NE age-67 result → selected influenza/dTp/zoster sheet → local German → French pharmacist result, private QR URL, anonymous public page with existing patient memory, exact read-aloud payload and native print invocation. All seven content paths plus invalid-ID/language probes returned HTTP 200; French zoster SSR contains no personal next-dose date. Preview build OK.
- **Watch out**: the current facade supplies draft placeholders, not finished reviewed Part A explanations; these protected texts were not modified. Live tablet layout and A4 PDF output remain unverified because the preset Chromium executable is missing. Only qrcode.react was added; no audio SDK, API or persistence was introduced.

### D17 — Pipeline 1, deterministic part: table and seeds to `knowledge.json` without a model (Sat 03:41, tech lead, lane kb)
- **Question**: how much of the knowledge base can be built and checked with no model at all, and how do we know the extraction itself is right?
- **Alternatives**: let subagents read the cantonal Excel and the PDFs (rejected: nothing to prove a cell was copied right); parse everything with plain Python and check it three times (chosen): a validator with an exit code, pytest, and a sample check done by another reader.
- **Decision**:
  - `pipeline/navkb/` (Python, offline, no external API, data pack read-only): PDF text page by page (PDF index base 1, two-column order, rotated margin text and footers written after the body), the cantonal table from sheet Rules only (the Overview sheet is formulas and is used as a control), conflict detection, validator, deterministic build (sorted keys, no timestamp), then the zod gate `kb:check`.
  - A PDF quote is accepted only as a contiguous passage of the cited page after normalisation (NFKC, soft hyphen, line-break hyphenation, typographic quotes, spaces; no case or dash folding). A table quote must equal the cell.
  - `rules` is empty until B2. This build holds only what needs no interpretation: permissions, cantons, national rules, sources, conflicts.
  - The 12 booklet rows of the metadata sheet are read but kept out of `sources` (their file names carry the fictional patient names; `DocId` has no booklet id).
  - `sourceIds` of a permission row lists D04 whenever pharmaSuisse is part of the evidence in column J.
  - Two answer-template keys are used by `whereToCheck` and must be added by the back lane in `src/i18n/answers.ts`: `check.cantonal_authority {canton}` and `check.official_document {title, url}`.
- **Measured** (`bun run kb:build`, `bun run kb:test`, `pipeline/tools/verify_sample.py --seed 917050`):
  - 208 cantonal permissions (Allowed 171, Not in cantonal list 32, Follow-up doses only 5; pharmaSuisse column 173 / 30 / 5), 26 cantons, 8 national rules, 30 sources (10 from the metadata sheet, 20 cantonal texts).
  - 108 conflicts: 104 detected in the table with no model (status 2, minimum age 1, inferred 3, follow-up only 5, component 2, age per product 1, pharmaSuisse only 58, older cantonal text 14, source and status disagree 10, pre-reform canton 2, assumed conditions 6) and 4 written by hand with both passages (RSV adult age bands, tetanus after injury, COVID-19 preferred period, RSV allowed but not reimbursed).
  - 152 citations checked, 0 issue. 117 pytest tests pass. Rebuild gives the same 507,843 bytes.
  - Printed page number = PDF index on 49/50 pages of D01, 21/21 of D02, 6/7 of D03 (the other pages print no number).
  - Sample check by another reader: 15 permissions drawn at random, re-read from the xlsx as zip + XML (no openpyxl, no pipeline code): 239/239 fields identical. 10 extracted pages drawn at random and compared with the PDF page: no missing text, no altered number, 2 reading-order defects found and fixed (footer written between the two columns on even pages of D01; three-column table row read middle, left, right). The fix changed the line order on 34 of 91 pages and the set of lines on 0; the 35 quotes of the mocks are still found.
  - Negative test on the real seed file: one age altered in a quote → `kb:validate` and `kb:build` exit 1 with the seed id, `knowledge.json` not rewritten.
- **Watch out**:
  - In tables the extracted cells are complete but keep no link to their row and column (D01 Table 5 p34, Table 10 p42). The verbatim check cannot prove which row a value belongs to: every rule read from a table needs a human look at the PDF page in B2.
  - A truncated quote is still verbatim: the validator cannot see a missing condition. The number check accepts digits only (a number written in words is not checked).
  - Conflicts left "open" until the mentors answer: RSV adult age bands (question 7), follow-up doses only (question 5), pre-reform cantonal texts GE and TI (question 1).
  - `knowledge.json` weighs 508 KB before any rule: watch the bundle size when the engine imports it.
  - The French summary of the change-log entry was not reviewed by a French-speaking pharmacist.
- **Analogy**: the price list is typed from the official tariff by a clerk who cannot improvise; a second clerk re-reads random lines against the original before the shop opens.
- **Code**: `pipeline/navkb/` (`extract_pdf.py`, `excel.py`, `conflicts.py`, `validate.py`, `build.py`), `pipeline/seeds/conflicts.json`, `pipeline/tools/verify_sample.py`, `pipeline/kb_check.ts`, `src/knowledge/knowledge.json` · **Partner quote**: —

### D18 — Narrow engine behind the unchanged facade: real for 2 vaccines, mock for 6, knowledge loaded on demand (Sat 04:40, tech lead, night block B3)
- **Numbering**: written as D16 on worktree-back; renumbered D18 at the merge into main (main already held D14-D16 from the front end; pipeline 1 became D17).
- **Question**: how do we put real computed verdicts on the screens before the full rule set (B2) exists, without changing a facade signature and without showing a mock as a real answer?
- **Alternatives**: wait for the B2 rules (nothing real at the 10:00 slot); switch the whole facade to the engine with only 2 vaccines encoded (6 cards would say "information missing"); hybrid backend (chosen): the engine answers `influenza` and `dtp_booster`, the 6 other cards stay mock cards, and `knowledgeVersion` keeps a "-mock" suffix so the MOCK badge stays.
- **Decision**:
  - `src/engine/` is pure TypeScript: one evaluator per rule type, four independent layers per card (status, permission, medical order, OKP coverage), permission precedence of D9. No number of the plan is written in the code: a test scans the engine files for numbers of 2 digits or more outside the date helpers.
  - Medical rules come from `src/engine/__fixtures__/kb.min.json` (built by `eval/kb_min.py`, quotes checked by the pipeline validator); permissions, conflicts and sources come from the real `knowledge.json`. The fixture rules are used only while `knowledge.json` has 0 rules.
  - Follow-up questions are found by replaying the evaluation with "yes" and "no": a question is asked only if a requested card changes, and it names only requested vaccines. At most 3 replayed questions at a time.
  - Conflicts carry a readable name for each side (`AppliedConflict.valueLabels`, optional field) and the pharmaSuisse side is cited from the PDF D04 (legend, page 1), not from the Excel cell.
  - `knowledge.json` is loaded by a dynamic import. Facade results contain no measured time (`computedInMs` = 0), so two evaluations of the same input are deeply equal; the measured time is read with `lastEvaluationMs()`.
- **Measured**:
  - Fixture: 30 rule rows, 82 citations, 0 validator issue (238 citations checked in the merged knowledge base).
  - `bun run test`: 142/142 in 11 files (73 existing + 69 new). Trial merge with `main` at ac73cb4 in a throwaway worktree: 164/164 in 13 files, `tsc` and `bun run build` OK, one conflict (this file).
  - Bundle (client, `bun run build`): main chunk 651.89 kB (204.71 kB gzip; 604 kB before the engine and the templates); `knowledge` chunk 343.27 kB (23.11 kB gzip) and `kb.min` chunk 57.31 kB (7.28 kB gzip), both lazy, neither inside the main chunk.
  - Engine time: first cold evaluation of booklet B2 = 16.84 ms in the console demo (`bun run eval/demo-b2.ts`, 1 run, laptop); a test asserts < 50 ms.
  - Booklet B2, dT: 5-step trace 07.09.2004 → age 45 → 20 years → 07.09.2024 → due; identical dates in DE and FR.
  - Browser check on the trial merge (dev server): tetanus question in NE → 2 questions, both for the requested card; answer "no booklet" → "doctor needed" with D01 and D03 passages; switch to French → same card; 0 console error.
- **Watch out**:
  - Choices made without validation (night): "Follow-up doses only" rows → doctor (mentor question 5); unknown vaccination status → medical order for every vaccine (D03 p3); OKP rules evaluated at 01.01.2027 (mentor question 1); start of the flu window "mid-October" encoded as 15.10 (mentor question 8).
  - Before the knowledge chunk has arrived, `evaluateConsultation` throws "still loading" and the badge shows the mock version; the chunk starts loading at the first facade call.
  - The fixture rows are "validated" by the validator, not approved by a human: every engine card carries the "rule not yet reviewed" badge.
  - The question parser and the booklet reader are still the mock ones. Canton names in `src/i18n/cantons.ts` do not come from the pack.
- **Analogy**: two counters are already staffed by the real clerk; the six others still show a sample form, and a sign says so.
- **Code**: `src/engine/`, `src/lib/engine.ts` (`createRealBackend`, `createHybridBackend`, `loadKnowledge`), `src/i18n/answers.ts`, `src/i18n/cantons.ts`, `eval/kb_min.py`, `eval/demo-b2.ts` · **Partner quote**: —

### D19 — Rules are tri-state functions: -1 undefined, 0 false, 1 true (Sat 10:40, tech lead, T04)
- **Numbering**: next free number on `main` when written; renumber at merge time if another entry took D19.
- **Question**: how does a rule say "I cannot decide, a fact is missing" without the engine turning it into "no"?
- **Alternatives**: booleans (a missing fact silently becomes false: rejected); `true | false | "unknown"` (what the night engine used: works, but the UI and the pipeline had no shared, numeric type); `Tri = -1 | 0 | 1` in `src/lib/contracts.ts` with explicit AND/OR (chosen, decision of Sat 09:20).
- **Decision**: every evaluator returns `applies: Tri`. AND: any 0 gives 0, else any -1 gives -1, else 1. OR: any 1 gives 1, else any -1 gives -1, else 0. Every calculation step carries `result: Tri`, rendered "ja / nein / unbekannt" and "oui / non / inconnu" by the template `calc.tri`. Rule rows keep their parameters and citations unchanged: `knowledge.json` and its zod gate do not change.
- **Measured**: `bun run test` 184/184 (174 before + 10 new: 6 for the tri-state logic, 4 for step results). `tsc --noEmit` clean.
- **Watch out**: the "Show calculation" panel (`src/components/verdict/VerdictCard.tsx`, front lane) does not display `result` yet. `result` is optional in the contract so the mocks still type-check; the engine always sets it.
- **Code**: `src/lib/contracts.ts` (`Tri`, `triOf`, `CalculationStep.result`), `src/engine/conditions.ts` (`triAnd`, `triOr`), `src/engine/rules/*.ts`, `src/i18n/answers.ts` (`calc.tri`)

### D20 — Booklet reader transcribes name and address for prefill; per-field warnings (Sat 11:46, WilenYaici, #51)
- **Question**: should the vision model transcribe the patient's name and address, and how does the review screen say which field is uncertain?
- **Alternatives**: (1) never transcribe name or address (D3, ARCHITECTURE §10 before this entry): less data in the vision call, but the pharmacist retypes them; (2) transcribe them as written to prefill the review screen, held in memory only (chosen, Part B decision of Sat 05.12). Warnings: one confidence object + free `unclearNotes` (before) vs a typed warning per field (chosen).
- **Decision**:
  - `BookletReading.header` gains `nameRaw` and `addressRaw` (as written, `[?]` for unreadable characters). Memory only: never stored, never logged, never sent anywhere except the one vision call; the engine never reads them. Booklets are fictional.
  - `BookletLine.fieldWarnings` (server, transcription only: `unreadable_chars`, `low_confidence`, `multiple_readings`, derived by the server code from the field text, `confidence` and `dateReadingsRaw`, never written by the model, so they cannot contradict those fields) and `InterpretedBookletEntry.warnings` (browser: the line's warnings + `unknown_section`, `misplaced_section`, `copied_or_no_stamp`, `century_conflict`, `unknown_brand`). Split because the server never sees the brand table or the birth date. `BookletReading.headerWarnings` covers the header (a doubtful birth date or postcode sets age and canton of every card). `needsPharmacistConfirmation` stays the single gate.
  - The review screen's "confirm high confidence" button no longer confirms a row that needs the pharmacist (found in review of PR #61; regression test added).
  - Name and address travel inside `BookletReview` (memory) but the engine never reads them: `inputFromBooklet` uses only the interpreted birth date and the inferred canton.
  - `bbox` stays optional (`null` → the UI shows the full page).
  - Copied, patient-reported or unstamped entries ("(recopié)", "lt. Pat.", no stamp or signature) will count as documented doses with the warning `copied_or_no_stamp` (#7 amendment (c), applied in T07; mentor question 9 still open). Until T07 the mock B2-01 keeps `documented: false`.
- **Why (with the number)**: TO MEASURE (prefill time saved per booklet). `bunx tsc --noEmit` clean, `bun run test` 185/185 (184 + the bulk-confirm regression test, which fails without the fix). The demo mocks carry the warnings of their flagged lines (B1-08, B1-12, B2-01, B2-06).
- **Watch out**: guardrail 6 (slide 11): the photo already goes to a cloud vision model (mentor question 3, still open); transcribing the name adds identifying text to the model's answer. Mitigation: memory only, no logs, no cache, fictional booklets only. If the mentors answer "no", revert to option 1 (set both fields to null in the prompt and the schema).
- **Code**: `src/lib/contracts.ts` (`BookletFieldWarning`, `BookletReading.header`, `BookletLine.fieldWarnings`, `InterpretedBookletEntry.warnings`), `src/mocks/booklets.ts` (name/address null; warnings on the flagged lines B1-08, B1-12, B2-01, B2-06), `src/components/booklet/review.ts` (bulk confirm) · **Partner quote**: —

### D21 — Eval runner: gold cases scored through the real engine, safety errors fail the run (Sat 11:30, tech lead, T26)
- **Numbering**: written as D20 on the eval branch; renumbered D21 at the merge into main (main already holds D20, the booklet reader).
- **Question**: how do we measure accuracy and safety on the 12 acceptance tests, and stop a change that makes the tool unsafe?
- **Alternatives**: vitest assertions per case (a wrong rule fails the whole suite, no accuracy number); score the hybrid backend the app shows (would score the mock cards); run every gold case through `createRealBackend` on the merged knowledge base, score each expected field, and fail only on safety errors (chosen).
- **Decision**:
  - `bun run eval` reads `eval/cases/*.json` (T25), evaluates each case once with the real engine for all eight vaccines (a vaccine without rows answers "information missing", never a mock card), and the refusal cases through the question parser.
  - Safety error = the gold says doctor, medical order, unknown or "information missing" and the engine lets the pharmacy act alone or gives a firm status; or the gold says due, booster due or catch-up needed and the engine gives a firm not-due answer (up to date, not indicated, not yet due: a missed vaccination, review B2); or a question that must be refused is answered; or a restrictive card is missing. Exit 1 on any safety error. A wrong non-safety field lowers accuracy only.
  - DE/FR parity: every `TemplateRef` of every result is rendered in DE and FR, and the two must carry the same digits (dates, ages, intervals).
  - Output: `eval/out/report.md|json` (gitignored, laptop latency) and `eval/out/test-score.json` (committed), read by the next `kb:build` as `testScore`.
- **Measured** (`bun run eval`, N = 16 cases, 38 expected fields, today 05.12.2026, knowledge 2026-12-05.1 with 37 rules):
  - Cases passed 10/16; fields correct 29/38; **safety errors 0**; DE/FR identical 16/16 cases (645 sentences).
  - The zero shows that the engine gives no firm answer where it has no rule (the missing TBE, RSV, COVID-19 and meningococcal rows answer "information missing"). It does not show that the firm answers are right.
  - Per vaccine: influenza 4/4, zoster 10/10, dT 9/9, pneumococcal 2/2; TBE 0/3, RSV 0/3, COVID-19 0/1, meningococcal 1/2 (no rule rows yet: T16-T19). All 9 wrong fields are "information missing" or "unknown" where the gold has a firm answer: the safe direction.
  - Engine latency over 100 runs: p50 1.19 ms, p95 10.08 ms (laptop, cold first run included).
- **Watch out**: the gold encodes CASE.md's expectations, including the TO VERIFY items in their stricter reading; the mentors may change them. Parity checks digits, not wording.
- **Code**: `eval/runner.ts`, `eval/run.ts`, `eval/run.test.ts`, `pipeline/navkb/candidate.py` (`load_test_score`)

### D22 — Front V3: one page, the form first, then the answer (Sat 15:50, tech lead)
- **Question**: how does the pharmacist get the answer in under 30 s without learning five screens?
- **Alternatives**: keep the five separate screens (home, consultation, result, booklet, explain); a chat as the entry point (rejected by the team: the pharmacist fills a form, no chatbot); one page `/` with two states (chosen): two buttons side by side, "Scan the booklet" and "Fill in the form" (the form is shown only after the second one); then the answer, with a box that recaps the patient above a contents list on the left. A round icon opens a chat panel for further questions.
- **Decision**:
  - Reference = the validated prototype: 8 captures at 1280 px and their sources in `docs/design/v3/`; each screen was compared with its capture in the browser.
  - `src/components/flow/NewPatientPage.tsx` is the only file of the flow that evaluates through the facade (`src/lib/engine.ts`); the 13 other components receive contract types as props. No contract, engine, rule or server file changed.
  - Fonts: no font file. Text in the system font, headings in serif, through two CSS tokens. This replaces the IBM Plex files of D10 (12 files removed from `public/fonts/`).
  - No product or team brand: check mark + "Impf-Navigator / Navigateur vaccinal" in the shell and the favicon.
  - Name, first name and birth date are optional and stay in memory; the name never enters the engine input. The UI never computes an age.
  - Questions keep their order of first appearance while the pharmacist answers (the engine sends them in batches of at most 3).
  - The patient sheet lists the vaccines asked about, plus those with a dose due or planned.
  - The old routes `/consultation`, `/result`, `/booklet` stay in the repository with their tests; no link leads to them. Removal = a later pull request.
- **Measured**: `bun run test` 283/283 in 25 files (23 new flow tests, all through the real facade: every text on screen is compared with the facade output for the input the screen produced); `bunx tsc --noEmit` clean; `bun run build` OK, main chunk 387,884 bytes (113,141 gzip). Three mutation checks (calculation steps reversed, source version hidden, name leaking into the input) each make a test fail. Browser check at 1280 px: form, answer, booklet, conflict, chat, sheet; 0 console error after the hydration fix.
- **Watch out**:
  - The questions are chosen by the engine (`src/engine/followups.ts`: a question is asked when "yes" and "no" give a different card), not by the UI. `PatientInput` has no sex and the pregnancy rules carry no age limit, so pregnancy is asked for any age (seen with 88 and 5 years): to fix in the engine lane, with a sourced limit.
  - The chat is an icon and an animated panel only: it sends nothing and answers nothing. What it may answer is a team decision (a model writing an answer breaks the rule "the LLM never explains").
  - Booklet reading is still the facade's simulated reader (2 demo booklets, no name returned): the recap shows "not read" for the name until the real reader is merged.
  - The light grey of secondary text on the page background is under the 4.5:1 contrast ratio (TO MEASURE and fix before the pitch).
  - Small differences from the captures: the patient box, a recap of the questions (answer given or "not answered") and the contents are on the left as soon as the form is open or a booklet is read (not only on the answer); a discreet row of example booklets under the two buttons, named by number and canton; a "correct" link on every booklet row, short vaccine names on the pills, conflicts that do not change the answer folded behind a link.
- **Analogy**: one counter form, then one answer sheet; the patient's card stays pinned on the left.
- **Code**: `src/components/flow/`, `src/routes/index.tsx`, `src/components/app/AppHeader.tsx`, `src/styles.css`, `src/test/flow.test.tsx`, `docs/design/v3/` · **Partner quote**: —

### D23 — Patient sheet as a PDF with our theme, QR code to an anonymous sheet (Sat 15:50, tech lead)
- **Question**: how does the patient leave with the explanation, in our visual identity, without any consultation data in a link?
- **Alternatives**: browser print only (the result depends on the browser, no file to open on a phone); a PDF made on the server (the Cloudflare Worker runtime has no headless browser, and the consultation would leave the device); `@react-pdf/renderer` 4.9.2 in the browser, loaded on demand (chosen).
- **Decision**:
  - One model (`sheetModel.ts`) built only from facade output: `getPatientExplainers()` for the four blocks, `verdict.reasons` and `verdict.nextDoseDate` for the "for you" line. No sentence is written in a component.
  - The same model is rendered as the screen sheet, as the PDF (page colour, check mark, serif headings, same order) and as the public page.
  - The QR code encodes `/sheet/<vaccine ids>?lang=<de|fr>` and nothing else. The public page builds the model with no result: no "for you" line, no date.
  - PDF fonts are the built-in Times and Helvetica, the closest to the screen fonts without embedding a font file.
- **Measured**: lazy chunk `SheetPdf` 1,257,826 bytes (460,774 gzip), requested only on `/explain` and `/sheet/*`; PDF for 2 vaccines 4,980 bytes with the "for you" lines, 3,558 bytes for the anonymous sheet (browser, `fetch` of the blob, header `%PDF-`). 13 sheet tests: every text equals the facade text in DE and FR, the anonymous model has no date and no reason, every character of the DE and FR texts exists in the PDF fonts, the QR address holds only vaccine ids and the language.
- **Watch out**:
  - The QR code uses the address the app is opened with: on `localhost` a phone cannot reach it. For the demo, open the app through the laptop's network address, or deploy (T02).
  - The explainer texts are still the facade's draft placeholders, for 3 vaccines; the sheet shows them as drafts.
  - "Read aloud" still hands the reviewed text to a toast: the ElevenLabs call is not wired (`src/server/voice-token.ts`).
- **Analogy**: the pharmacist prints the leaflet from the same master copy the screen shows; the QR code is the blank leaflet, without the patient's line.
- **Code**: `src/components/patient/sheetModel.ts`, `SheetPdf.tsx`, `useSheetPdf.ts`, `SheetView.tsx`, `PublicSheet.tsx`, `PatientWorkspace.tsx`, `src/routes/sheet.$vaccineIds.tsx`, `src/test/patient.test.tsx` · **Partner quote**: —

## 3. Measurement log

| When | What | Value | How it was measured (script / command / sample) |
|---|---|---|---|
| Sat 11:30 | Accuracy on the gold cases (16 cases, 38 fields) | 16/16 cases, 38/38 fields, 0 safety errors, DE/FR same dates and numbers 16/16 (after all rule rows and the English texts) | `bun run eval`, N = 16 (D21) |
| Sat 11:30 | Engine latency, 100 runs over the gold cases (laptop) | p50 0.80 ms, p95 2.83 ms | `bun run eval` (D21) |
| Sat 04:35 | Engine time, first cold evaluation (booklet B2, 8 cards) | 16.84 ms | `bun run eval/demo-b2.ts`, 1 run, laptop (D18) |
| Sat 04:35 | Client chunks after the engine | main 651.89 kB (204.71 gzip); knowledge 343.27 kB (23.11 gzip), lazy | `bun run build` (D18) |
|  | p50 LLM latency |  |  |
|  | Valid JSON rate |  |  |
|  | Time to first audio (voice) |  |  |
|  | Time per unit: baseline vs our product |  |  |
|  | Cost per call / per user per month |  |  |

## 4. Surprises (= "the result that surprised us")

- 114 green tests did not see it: reading 10 random extracted pages against the PDF found two reading-order defects in the text extraction (D14). Fixed before any rule was extracted.
- The measured computing time stored inside the result made two evaluations of the same input unequal: one front-end test on `main` failed on the trial merge (163/164). The time now lives outside the result (D18).
-

## 5. Real vs simulated in the demo

| Real | Simulated |
|---|---|
|  |  |

## 6. Partner quotes (Saturday slots)

- "…" (name, role)
