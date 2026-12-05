# PR #40: T14 zoster rule rows (base t12, head t14)

**Verdict: CHANGES REQUESTED** (2 blocking findings)

Base status: #39 (t12) and #37 (t11) are still OPEN, not merged. The diff against t12 includes the T11 evaluators (merge commit 6615290). Review was done against the t14 head b2f33f5.

## Results
- `bun run test`: 17 files, 211/211 passed.
- `bun x tsc --noEmit`: exit 0.
- `bun run eval`: exit 1. `eval/run.ts` is still the B0 placeholder ("runner not written yet, B7"), so no accuracy is measured. This is not a safety error, but the eval gate cannot pass yet.
- Python `kb:test` / `kb:validate` not run: pip is broken here. The verbatim-quote check was not re-run. I could not extract text from the D01/D02 PDFs (no pdftotext/pypdf; a raw stream parse covered only part of the text), so quotes and page numbers are UNVERIFIED against the PDF.
- Probe results (throwaway test, removed; output in `<scratchpad>/probe40.txt` and `probe40b.txt`):
  - 67 NE, dose 1 2026-10-15: not_yet_due, next 2026-12-15, pharmacy_may_vaccinate (matches CASE test 3).
  - 55 immunodeficiency ZH: due, doctor_needed (matches the ZH exclusion).
  - 55 immunodeficiency BE: due, medical_order_needed.
  - 66 immunocompetent ZH: due, pharmacy_may_vaccinate, covered.
  - 30, severe immunodeficiency, NE: not_indicated (see finding 2).
  - 67 NE, dose 1 partial date "2026-11": next dose 2027-01-01 (see finding 1).
- No medical number hard-coded in `src/engine` (only date helpers, which are allowed).
- `reviewStatus` is "validated" in knowledge.json (all 35 rules), as the rule requires. The proposal JSONL says "proposed", which is consistent with the review queue. #21 is not a PR in this repo, so I could not check it.

## Blocking findings

1. **Ambiguous date shows the early reading only, unlike the interval evaluator.** `src/engine/recommendation.ts` lines 514-536 (`seriesStatus`). The branches are computed for the early and the late reading. When both branches agree on status, the code uses `first` (the early reading) for `nextDoseDate`, `value.nextEarliest` (line 536). `intervalStatus` (line 590) uses the latest reading, and its comment says that is the safe choice.
   - Failure scenario: a zoster dose 1 recorded as "2026-11" (partial). The probe returns "Noch nicht fällig: Dosis 2 ab 01.01.2027". If dose 1 was 30.11.2026, the earliest safe dose 2 is 30.01.2027. The pharmacist gives dose 2 about four weeks early, below the 2-month schedule of D01 p15. The card shows no uncertainty.
   - Fix: for the series, take `max` over both branches' `nextEarliest` (or show both dates and mark the card as "confirm date"), and add a test with a partial date.

2. **The 18+ immunodeficiency tier does not match its own quote.** `knowledge.json` `ZOS.REC.RISK_IMMUNODEFICIENCY` (around line 17836; tier 2 with `minAgeYears: 18` around line 17869). The citation quote is "Personen ≥ 18 Jahre, die derzeit an einer schweren Immunschwäche leiden oder die aktuell bzw. in absehbarer Zeit eine immunsuppressive Behandlung erhalten". The params encode only `immunosuppressive_therapy` for the 18+ tier. The engine has no "severe" flag, so a person aged 18-49 with a severe immunodeficiency is not recommended.
   - Probe: 30 years old, NE, `immunodeficiency: yes` gives `not_indicated`, and no card says "recommended". The rule is written in the row's `notes`, but a row must not state a rule its params do not encode.
   - Fix: add the `immunodeficiency` flag to the 18+ tier and remove the note, or narrow the quote to what the params encode and add a `pending` follow-up. Either way, the quote and the params must agree.

## Non-blocking findings (need a decision)

3. **Same condition, different permission by age.** Immunosuppressive therapy triggers `MO.IMMUNODEFICIENCY` (whenAny includes `immunosuppressive_therapy`). At 55 with immunodeficiency in ZH the permission is `doctor_needed`. At 30 with immunosuppressive therapy in ZH the probe returns `pharmacy_may_vaccinate`, with coverage `not_covered`. The medical-order layer seems to apply only when OKP covers the dose. CASE.md lists immunodeficiency as a doctor case. Ask the mentors (or D03 p3) whether a self-pay immunosuppressed adult may be vaccinated by the pharmacy. Until then, the safer default is to route immunodeficiency to a doctor for zoster.

4. **Coverage row setting.** `ZOS.OKP.RISK_IMMUNODEFICIENCY` has `setting: "pharmacy_without_order"`, but its notes say immunodeficiency needs a medical order. The engine handles this through the MO row, which works in the probes, but the row itself is contradictory. Change the setting or the note.

5. **Severe immunodeficiency schedule.** `ZOS.SERIES` encodes dose 2 at 2 months. D01 p24 (quoted in the row's notes) says 1-2 months for severely immunocompromised people. Encoding 2 months only delays the card (conservative), so this is not blocking. Make the row say so in its `notes` (it does), and check it with the mentors.

## Nits
- `src/test/patient.test.tsx` and `consultation.test.tsx` now depend on zoster being real. Both were updated, but add a comment on why the expected follow-up list changed.
- `pipeline/proposals/zoster.jsonl` says `proposed`, while `knowledge.json` says `validated`. Document the step that promotes them.
- The DECISIONS.md entry (9 lines) has no measured number for the new evaluators.

## Checks to re-run after fixes
- `bun run test` (17 files), `bun x tsc --noEmit`
- `bun run kb:build`, `bun run kb:test`, `bun run kb:validate` on a machine with Python (not run here)
- A partial-date zoster dose 1 ("2026-11") test: next dose date must be the later of the two readings, or the card must be "information missing"
- A 30-year-old with immunodeficiency in NE: must not be `not_indicated`
- Verbatim check of the ZOS quotes against D01 p15, p24 and D02 p19 (not done here)
