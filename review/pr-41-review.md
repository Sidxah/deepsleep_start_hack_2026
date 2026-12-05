# PR #41: T15 pneumococcal rule rows (base t14, head t15)

**Verdict: CHANGES REQUESTED** (1 blocking finding)

Base status: #40 (t14) is OPEN. Its own base #39 (t12) and #37 (t11) are OPEN too. The diff against t14 shows only T15 (3 commits). Review was done against the t15 head a6a8d1c.

## Results
- `bun run test`: 18 files, 218/218 passed.
- `bun x tsc --noEmit`: exit 0.
- `bun run eval`: exit 1. `eval/run.ts` is still the B0 placeholder ("runner not written yet, B7"). No accuracy is measured.
- Python `kb:test` / `kb:validate` not run: pip is broken here. The verbatim quote check was not re-run. The D01 p16 / D02 p10 PDFs could not be read here (no PDF text tool), so quotes and pages are UNVERIFIED against the PDF.
- Probes (throwaway test, removed; output in `<scratchpad>/probe41.txt`):
  - 67 NE, record yes, no PCV: due, doctor_needed, covered.
  - 67 NE, record not answered: information_missing (conservative, correct).
  - 67 NE, PCV13 2025-03 + PCV20 2026-01: up_to_date.
  - 67 NE, PCV13 2025-12-10: not_yet_due, next 2026-12-10.
  - 67 NE, PPV23 2019 only: due, next product PCV20 oder PCV21.
  - 67 ZH, no PCV: due, pharmacy_may_vaccinate (the demo flip).
  - 64 ZH, no PCV: not_indicated (age 65 minimum).
- No engine source changed in this PR; only pipeline rows, tests, templates, and one knowledge.json block (216 lines). The number scan of `src/engine` is clean.
- `reviewStatus` is "validated" for both rows, as required.

## Blocking findings

1. **"Higher valent than PCV15 at age 65 or older" is encoded without its age condition.** `pipeline/proposals/pneumococcal.jsonl` (row `PNC.TRANSITION.AGE65`, quote D01 p16 "Bereits höher valenter PCV als PCV15 im Alter von ≥ 65 Jahren erhalten: aktuell keine weitere PCV-Impfdosis empfohlen"). The row maps prior `PCV20` and `PCV21` to `next: []` with no age-at-dose check (the PR notes say so). `src/engine/rules/product-transition.ts` only looks at the class and the dates.
   - Failure scenario: a 67-year-old who received PCV20 at age 50 gets `up_to_date` and "Noch keine weitere Dosis nötig" (`reason.no_further_product`). The quoted text only says "nothing more" for a dose received at 65 or older. The pharmacist would not vaccinate a person the official text may still call due. This is a wrong "up to date" verdict, the most dangerous kind for this tool.
   - Fix: either (a) encode the age-at-dose condition in the row (the engine needs the age at each dose, which `HistoryEntry` may not hold; if not, add a `dateOfBirth`-based check) and return `information_missing` when the age at dose is unknown, or (b) keep the row out of `knowledge.json` until the mentors confirm the wording (question 4 family). Option (a) is the safe one.

## Non-blocking findings

2. **Mixed history is safe only by accident.** `PPV23 2019 + PCV13 2026-06` returns `information_missing` (prior product unknown). That is conservative and correct for the row set, but the pharmacist sees "check the booklet" even when the two doses are clear. Note it in the card's `notes`. Not blocking.

3. **Risk groups not encoded (D01 p26-28).** The PR says so. A 50-64 patient with a pneumococcal risk condition gets `not_indicated` (probe-equivalent: `50 ZH no row -> not_indicated`, test in the PR). This is a missed recommendation, not a wrong one. It must appear in the pitch as a known limit, or be fixed before the feature freeze. Decide with the team.

4. **Coverage row.** `PNC.OKP.AGE65` quotes "Kostenübernahme nur bei Verwenden eines Pneumokokken-Konjugatimpfstoffs (PCV)." (D02 p10), a line that is typo-prone in the PDF. The verbatim check must be run (see below).

## Nits
- `src/test/result.test.tsx` and `src/lib/engine.test.ts` now set `hasVaccinationRecord: "yes"` to make pneumococcal "due". That hides the "no record" path in those tests. Add one test that keeps "no record" to assert `information_missing`.
- The reason template says "Empfohlen: eine Dosis PCV20 oder PCV21." That is fine, but "eine Dosis" with an OR list reads well only in DE. Check the FR sentence with a French speaker.
- `pipeline/review/queue_pneumococcal.csv` has an empty `skeptic` column. The rule was not sent to the skeptic pass; say so in the PR.

## Checks to re-run after fixes
- `bun run test` (18 files), `bun x tsc --noEmit`
- Python: `kb:build`, `kb:test`, `kb:validate` (not run here; needs a working pip)
- Probe: 67 NE with PCV20 at age 50 must not be `up_to_date` (or must be `information_missing`)
- Verbatim check of PNC quotes against D01 p16 and D02 p10 (not done here)
- Demo flip: 67 NE with no PCV -> doctor_needed with both T01 and D04 passages; 67 ZH -> pharmacy_may_vaccinate
