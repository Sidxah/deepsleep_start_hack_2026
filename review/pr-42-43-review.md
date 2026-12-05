# Review of PR #43 (T26 eval runner)

Checks run on the PR heads: `bun run test`, `tsc --noEmit`, `bun run eval`. Python tests (`kb:test`, which check every gold quote verbatim against the PDF) could not be run on this machine. Nothing was merged.

| PR | Base | Tests | Verdict |
|---|---|---|---|
| #43 T26 eval runner | #41 (T15, still open) | 227/227, tsc clean, eval exit 0 | **Changes requested** (see B1–B3) |

---

## #43 · Eval runner: changes requested

Results match the author's report: 10/16 cases, 29/38 fields, 0 safety errors, exit 0. I confirmed this on the branch.

**B1. "DE/FR identical 16/16" overstates what is checked.** The parity check compares only the digits of the German and French sentences (dates, ages, intervals). The D20 entry says so in its "Watch out" line, but the measurement table and the headline say "identical". Change the wording everywhere to "same dates and numbers", so the number is not presented as a full translation check.

**B2. The "0 safety errors" figure misses one dangerous direction.** A safety error is counted only when:
- the gold says `information_missing`, `doctor_needed`, `medical_order_needed` or `unknown`, and the engine gives a pharmacy-alone answer or a firm status; or
- a question that must be refused is answered.

It is not counted when the gold says a firm answer and the engine gives a different firm answer that under-calls the vaccination, for example `up_to_date` where the gold says `due`, or `not_indicated` where the gold says `due`. That is a missed vaccination, which is the same safety concern. Add these cases to the safety count, or report them separately.

Also keep in mind: the 0 comes partly from the missing rule rows (TBE, RSV, COVID-19, meningococcal), which answer "information missing" by design. The report should say that the zero shows the engine does not answer firmly where it has no rule. It does not show the engine is right.

**B3. Merge order and base.** #43 is based on #41 (T15), which is still open, and #41 is based on #40 (T14), also open. Merge #40 → #41 → #42 → #43 in that order, then re-target #43 to `main` if GitHub does not do it itself.

### Not blocking
- `eval/out/report.*` is gitignored, `eval/out/test-score.json` is committed: as intended, but the D20 entry should mention that the latency figures are laptop-specific (the report gives 1.19 ms p50, my run on this machine gave 0.27 ms).
- `run.test.ts` covers the exit code, the safety rules and the parity function. Good.

## Checks to run before re-review of #43

```
bun run test
bun x tsc --noEmit
bun run eval        # must still exit 0
```
Also run `kb:test` on a machine with the Python dependencies, to confirm `test_eval_cases.py` (quote check) passes.
