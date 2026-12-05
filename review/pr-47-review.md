# Review: PR #47 "T19: meningococcal rule rows (all 8 vaccines real)"

**Verdict: CHANGES REQUESTED** (blocking: 1)

Branch `claude/project-thread-zxkill-t19`, judged against its base `claude/project-thread-zxkill-t18` (PR #46, OPEN, not merged). The diff against t18 is 9 files. #47 therefore rests on an unmerged base.

## Results (worktree at origin/claude/project-thread-zxkill-t19, detached)

| Check | Result |
|---|---|
| `bun run test` | 23 files, 249/249 passed |
| `bun x tsc --noEmit` | exit 0 (DE and FR mandatory keys enforced by `satisfies`/types) |
| `bun run build` | exit 0 (knowledge chunk lazy) |
| `bun run eval` | 16/16 cases, 38/38 fields, 0 safety errors, DE/FR 16/16, p50 1.03 ms |
| Pytest (`pipeline/`) | NOT run (pip broken here). Quotes checked separately, see below |
| Quotes | 14 citation passages of the 6 new meningococcal rows (incl. `limitations`) checked against extracted PDF text: 14/14 present on the cited page. Loose check (letters and digits only, so dashes and spacing are ignored). Not the pipeline validator |

Rows: all 6 new rows are `reviewStatus: "validated"`, `reviewedBy: null`. This is the same status as the 59 existing rows, so it follows the project convention. Stated limit: the validator has checked them, a human has not.

## Findings

1. **BLOCKING: the meningococcal series counts ACWY doses as MenB doses (false "up to date").**
   - `src/engine/history.ts` `TRACKED_ANTIGENS.meningococcal` = `meningococcal_acwy|b|c`. `src/engine/recommendation.ts` `seriesStatus()` takes every counted entry for `MEN.SERIES.ADOLESCENT` (`dose_count`, 2 doses at months 0 and 1). The rule is MenB-only, so its count is wrong.
   - Probe (temporary test file in the worktree, removed afterwards). Patient: 19 y, VD, documented history:
     - two ACWY doses (2025-01-10, 2026-01-10), no MenB: `up_to_date`, reason `series_complete` (2 doses), next dose null. Wrong: no MenB dose was given.
     - ACWY 2026-09-01 + MenB 2026-09-12: `up_to_date`. Wrong: MenB dose 2 is due 12.10.2026 (CASE test 6 logic).
     - MenB 2026-09-12 alone: `due`, due since 12.10.2026, correct.
   - Failure scenario: the pharmacist reads "up to date, no meningococcal dose needed" for a teenager who has never had MenB. This is the worst outcome the case names ("a wrong answer is worse than no answer").
   - The PR body lists this as "choices to review". It is not a presentation choice; it changes the verdict.
   - Fix: scope the series rule to `meningococcal_b` (a rule param such as `antigen`, or a separate card/series for ACWY), and count only that antigen in `dosesFor`. Add the two probe cases as tests in `src/engine/meningococcal.test.ts`, and one eval case.

2. Non-blocking: `src/knowledge/knowledge.json` `changeLog` still says "Noch keine Empfehlungsregeln" (no recommendation rules yet) with `ruleIdsChanged: []`. The statement is now false and "How it works" displays it (D8 requires an entry per KB change). Add a change-log entry for T19 in DE and FR.

3. Non-blocking: the 6 new rows are `validated`, not human-reviewed. `pipeline/review/queue_meningococcal.csv` has empty `skeptic` and `decision` columns. Confirm the card shows the "rule not yet reviewed" badge, as the engine PRs state for fixture rows.

4. Nit: `eval/out/test-score.json` (generated) and the DECISIONS measurement rows are in the diff. Keep the generated file out of the PR if the repo ignores it elsewhere.

5. Nit: `MEN.REC.ADOLESCENT_CATCHUP` applies to every age 11 to 19, not only to people who missed the 11 to 15 schedule. D01 p19 wording supports the rule as written. Worth one line in the mentor questions.

## Checks to re-run after the fix
- `bun run test`, `bun x tsc --noEmit`, `bun run build`, `bun run eval`.
- The two probe scenarios of finding 1 as tests (expect `due` with next dose 12.10.2026 for ACWY + MenB, and `due` / not `up_to_date` for two ACWY doses).
- `pipeline/tests` pytest and `kb:test` once pip works.
