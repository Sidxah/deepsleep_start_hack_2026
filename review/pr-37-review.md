# PR #37 review: T11 · Engine evaluators for the remaining rule types

**Verdict: CHANGES REQUESTED.** 3 blocking findings. The three fixes in `review/pr-37-feedback.md` are not done on the head (`fa29140`).

Head: `claude/project-thread-zxkill-t11` at `fa29140`. Base: `claude/project-thread-zxkill-t04`, which is already merged into `main` (PR #36). The PR body still says "re-target to `main`": do that before merging, so the diff is taken against `main`.

## Test results (run in a detached worktree, deps installed with bun)

- `bun run test`: **197 passed, 16 files, 0 failed** (matches the PR body: 197/197).
- `bun x tsc --noEmit`: clean (no output, exit 0).
- `bun run build`: exit 0.
- `kb:test` (pytest): not run. pip is broken on this machine.

## Feedback fixes status (`review/pr-37-feedback.md`)

| Fix | Status on head | Evidence |
|---|---|---|
| 1. Unknown facts give "information missing", not "not indicated" | **Not done** | Repro below, still `not_indicated` |
| 2. No silent "up to date" without a rule row | **Not done** | Repro below, still `up_to_date` |
| 3. Ambiguous dates computed both ways in product transition | **Not done** | Repro below, firm `not_yet_due` |

Repros: throwaway vitest file in the scratch worktree, rows built with `testRule` as in `src/engine/rules/schedule.test.ts`. Not committed.

- Fix 1: TBE, age 40, residence unknown, no exposure answer → `not_indicated` (`reason.not_indicated_from_inputs`). RSV, age 30, pregnancy unknown → `not_indicated` plus `reason.pregnancy_not_entered`. Expected: `information_missing` with the follow-up.
- Fix 2: RSV, age 70, age_range row only (no schedule row), one dose 2025-03-01 → `up_to_date`.
- Fix 3: pneumococcal, age 70, one PPV23 dose with `dateAlternatives` ["2025-01-19", "2025-11-19"], reference date 2026-06-01 → `not_yet_due` with 2026-11-19 (firm). The 2025-01-19 reading gives 2026-01-19, already due, so the readings disagree and the answer should be `information_missing` with a confirm-date reason.

## Blocking findings

1. **Unknown indication facts still give a firm "not indicated"** (Fix 1).
   `src/engine/recommendation.ts:120-134`. `evaluateIndication` returns `state: "not_indicated"` whenever no rule matched. It never checks whether `exposureRules`, `riskRules`, `pregnancyRules` or `ageRules` have `applies === -1`. Scenario: a TBE user aged 40 with unknown residence gets "not indicated" with no follow-up. The pharmacist reads a firm no. The exposure follow-up `lives_or_stays_in_tbe_risk_area` is never asked, because the card is not requested as a change.
   Fix: if no positive rule matched and any of the four lists has a `-1`, return `information_missing` plus the matching follow-up. Return `not_indicated` only when all are `0`.

2. **Single-dose fallback gives "up to date" without a rule row** (Fix 2).
   `src/engine/recommendation.ts:643-660` (`singleDoseStatus`), reached from `evaluateStatus` at line ~638. An indicated vaccine with no schedule row and one recorded dose returns `up_to_date` (`reason.single_dose_recorded`). Scenario: an RSV age_range row for 60+, a dose on 2025-03-01, age 70 → `up_to_date`, with no schedule row to back it. The project rule is that every answer traces to a row.
   Fix: either add an explicit `dose_count` row with `doses: 1` and delete the fallback (recommended), or return `information_missing` here.

3. **Product transition uses only the latest reading** (Fix 3).
   `src/engine/rules/product-transition.ts:50-51`: `lastDay` is `doses.flatMap(readings).sort().at(-1)`, so `earliest` comes from one reading only. `productTransitionStatus` at `src/engine/recommendation.ts:482-492` then returns a firm `not_yet_due`/`due` with no alternatives. `seriesStatus` (around line 510-520) and `intervalStatus` already compute both readings and return `information_missing` on disagreement.
   Scenario: the repro above. A pharmacist sees "PCV allowed from 19.11.2026" when the other reading gives 19.01.2026 (already due).
   Fix: compute `earliest` for the earliest and the latest reading. If they differ, return `information_missing` with `reason.confirm_date`. Add a test for the ambiguous PPV23 case at a date between the two readings.

## Nits

- `src/engine/rules/schedule.test.ts` header says the real rows "arrive with T14-T18" but the PR also ships `kb.min`/fixture rows. Stale comment, harmless.
- `exposure.lookbackYears` is unused (the PR body says so). Fine, but a `// TODO` would stop a future reader assuming it works.
- Fixture `src/engine/__fixtures__/test-kb.ts` must not reach `knowledge.json` (the feedback says so). Not the case on this head; keep it that way.

## Checks to re-run after the fixes

```
bun run test
bun x tsc --noEmit
bun run build
```

Add the three repro cases above as permanent tests (TBE unknown residence → `information_missing`; RSV age 70 with no schedule row and one dose → not `up_to_date`; PPV23 ambiguous date at 2026-06-01 → `information_missing`). Also re-run the pregnancy-not-entered case (RSV age 30 → `information_missing`, not `not_indicated`).
