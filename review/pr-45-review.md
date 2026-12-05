# PR #45 review: T17 TBE rule rows

**Verdict: CHANGES REQUESTED** (1 blocking: intermittently red test)
Head `claude/project-thread-zxkill-t17` (c1b9394). Base `claude/project-thread-zxkill-t16` (PR #44, OPEN, not merged). Reviewed diff: `origin/claude/project-thread-zxkill-t16..origin/claude/project-thread-zxkill-t17`.

## Results (worktree at origin/head, bun install ok)
- `bun run test`: 21 files, 238/239 on the first run. The failing test is `src/lib/engine.test.ts` > "facade: hybrid consultation > is deterministic; the measured time is kept outside the result": `expected 124.2 to be less than 50` (run 1, with three suites in parallel). The PR body says 239/239.
- Repeat runs of `src/lib/engine.test.ts` alone on PR #45: 65.6 ms (fail), then 16/16 pass, then 16/16 pass, 16/16 pass, 16/16 pass. Across all PR #45 runs: 2 fails in 8 runs. PR #44 (base): 0 fails in 4 runs.
- `bun x tsc --noEmit`: exit 0.
- `bun run eval`: exit 0, 14/16 cases, 34/38 fields, safety errors 0, DE/FR identical 16/16. Failing: 06 (meningococcal, not encoded until T19) and 07 (RSV, not yet in this branch). Both out of scope.
- Python (`kb:test`, pytest): NOT run (pip broken, no venv).
- Secrets scan of diff: nothing.

## Source check (TBE rows, D01 p22, D02 p14)
- TBE.REC.EXPOSURE: "Die ganze Schweiz, mit Ausnahme des Kantons Tessin, gilt als FSME-Risikogebiet", "...neu bereits ab 3 Jahren empfohlen" and "die in einem Risikogebiet wohnen oder sich dort zeitweise aufhalten" are on the cited pages (checked by reading the page text, column breaks only). Matches D01 and the TI exclusion.
- TBE.SERIES: "3 Dosen zu den Zeitpunkten 0, 1 und 6 – 12 Monate" on D01 p22; params `scheduleMonths: [0, 1, [6, 12]]`, `doses: 3`. Match.
- TBE.BOOSTER: "Eine Auffrischimpfung wird alle 10 Jahre empfohlen." (D01 p22); `intervalYears: 10`. Match.
- TBE.OKP.RESIDENCE / STAY: "Als FSME-Risikogebiet gilt die ganze Schweiz mit Ausnahme des Kantons Tessin." and "Die Impfung ist aber auch indiziert bei Personen aus dem Kanton Tessin, die sich zeitweise in einem Risikogebiet aufhalten" (D02 p14). Match.
- Probe: TI resident with residence TI and no stay -> `not_indicated`, pharmacy may vaccinate; TI resident with stay question -> covered by tests in `tbe.test.ts`.

## Findings

1. **BLOCKING. Flaky timing assertion in the suite.** `src/lib/engine.test.ts`, test "is deterministic; the measured time is kept outside the result": `expect(lastEvaluationMs() ?? Infinity).toBeLessThan(50)`. It fails when the machine is loaded (124.2 ms in the parallel run; 65.6 ms alone). With TBE rows encoded, cold evaluation takes longer than on PR #44. A timing check in a unit test makes `bun run test` red on some runs, and the PR claims 239/239. Fix: remove the timing assertion from the unit test (keep the timing in `eval/`), or use a generous bound (for example 500 ms) that cannot fail on a laptop under load.

2. **Non-blocking, medium. Residence canton inferred from the booklet postcode.** `src/engine/booklet.ts` `inputFromBooklet` now sets `residenceCanton = input.residenceCanton ?? review.reading.cantonInferred`. The postcode says where the booklet was read or where the patient lives. A patient living in a risk area who has a postcode from another canton (or the reverse) gets the wrong TBE residence without a question. The code uses it only for TBE, so the blast radius is small. Fix: ask the residence canton in the booklet flow, or show the inferred value as "to confirm".

3. **Non-blocking. Catch-up path is not from the source.** `tbe.test.ts` "CASE test 5" expects `catch_up_needed` for two doses in 2020 and a missing third dose. The PR says the catch-up procedure is not in D01 ("how to catch up an interrupted series is not in D01"). The status is firm, but the card's text should say "check how to catch up", not give a procedure. It is already marked TO VERIFY in CASE.md test 5, so this is a wording check only.

4. **Nit.** `eval/out/test-score.json` and `pipeline/review/queue_tbe.csv` are in the diff. The generated score file changes on every eval run. Same nit as #44.

5. **Nit.** `TBE.REC.EXPOSURE` has `lookbackYears: null` and no end date for a stay. This is right for D01 p22 but the card should not state a "stay" window.

## Checks to re-run
- `bun run test` at least 3 times; the timing test must pass every time after the fix.
- `bun x tsc --noEmit`, `bun run eval` (expect 14/16, 0 safety errors).
- Probe: booklet with postcode in TI and a stay answer "yes" -> indicated; postcode in TI and no stay -> not indicated.
- `kb:test` and `kb:validate` on the Python side (not run here).
