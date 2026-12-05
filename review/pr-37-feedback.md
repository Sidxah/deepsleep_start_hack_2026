# Feedback for PR #37 (T11 · Engine evaluators for the remaining rule types)

Status: changes requested. Not merged. Re-request review after the three fixes below.
Before merging: re-target the PR from `claude/project-thread-zxkill-t04` (merged #36) to `main`.

## Fix 1: unknown facts must give "information missing", never "not indicated"

Where: `evaluateIndication` in `src/engine/recommendation.ts`.

Problem: rules that come back as unknown (`-1`) are treated as "no" and the card falls through to `not_indicated`.

Reproduced on the branch:
- TBE, age 40, residence unknown, no exposure answer → `not_indicated`. Expected: `information_missing` with the follow-up question "lives or stays in a TBE risk area?".
- TBE, residence TI (excluded), exposure unknown → `not_indicated`. Same expectation.
- RSV, age 30, pregnancy unknown → `not_indicated` plus "pregnancy not entered". Expected: `information_missing`.
- `risk_group` rules at `-1` (e.g. immunodeficiency unknown) take the same path.

Fix: if no indication rule matched and at least one of `age_range`, `risk_group`, `exposure`, `pregnancy_window` is `-1`, return `information_missing` and the matching follow-up. Return `not_indicated` only when every rule is `0`.

Tests to add: one per case above.

## Fix 2: no silent "up to date" without a rule

Where: `singleDoseStatus` in `src/engine/recommendation.ts`, reached from `evaluateStatus`.

Problem: any indicated vaccine with no schedule row and one recorded entry shows `up_to_date`. That is an answer with no rule behind it.

Fix (choose one):
- (a) Make the single-dose case an explicit rule row (`dose_count` with `doses: 1`), and delete the fallback; or
- (b) Keep the fallback but return `information_missing` when no schedule row exists.

Recommendation: (a). It keeps every answer traceable to a row, which is the project rule.

Test: a vaccine with an indication row and no schedule row must not show `up_to_date` from a single entry.

## Fix 3: ambiguous dates computed both ways in product transition

Where: `evaluateProductTransition` in `src/engine/rules/product-transition.ts` and `productTransitionStatus` in `src/engine/recommendation.ts`.

Problem: `earliest` is computed from the latest reading only (`doses.flatMap(readings).sort().at(-1)`). `seriesStatus` and `intervalStatus` already compute both readings.

Fix: compute `earliest` for the earliest and the latest reading, as `seriesStatus` does. If the two results disagree, return `information_missing` with the confirm-date reason.

Test: a product-transition case with an ambiguous last date whose two readings give different next dates.

## Not blocking

- `NOT_ENCODED_TYPES` is empty now: correct, keep the comment.
- Test fixtures in `src/engine/__fixtures__/test-kb.ts` must not reach `knowledge.json` (they do not in this PR; keep it that way).

## Checks to run before re-requesting review

```
bun run test
bun x tsc --noEmit
bun run build
```
