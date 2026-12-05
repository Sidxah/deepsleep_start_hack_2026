# Review of merge request #37 (2026-12-05)

Reviewer: Claude (requested via /superpowers:requesting-code-review).
Checks run on each PR head: `bun run test`, `tsc --noEmit`, `bun pipeline/kb_check.ts`. The Python pipeline tests (`kb:test`) could not be run on this machine (pip fails on startup, no pytest/pymupdf/openpyxl available), so PR #38's pipeline tests are taken from the author's report, not re-run.

| PR | Title | Base | Tests | Verdict |
|---|---|---|---|---|
| #37 | T11 · Engine evaluators for the remaining rule types | #36 | 197/197, tsc clean | **Changes requested, not merged** |

---

## #37 · Engine evaluators for the remaining rule types: changes requested, not merged

Tests pass (197/197, `tsc` clean). The problems are in behaviour, and two of them break the rule the PR itself documents (D19 and `docs/case/ARCHITECTURE.md` §3: "a card decided by a rule at -1 gives `information_missing` or a follow-up question, never a firm status").

### 1. [important] An unknown fact in an indication gives a firm `not_indicated`

`evaluateIndication` (`src/engine/recommendation.ts`) only matches rules with `applies === 1`. A rule at `-1` (unknown) is treated like "no", and the card falls through to `not_indicated`. The `ageUndecided` check covers only age.

Reproduced on this branch with a temporary probe test (removed afterwards):

- TBE, age 40, residence canton unknown, no exposure answer → `status: not_indicated`, reason `reason.not_indicated_from_inputs`. Expected: `information_missing` (+ the follow-up "lives or stays in a TBE risk area?").
- TBE, residence TI (excluded), exposure unknown → `not_indicated`. Same problem.
- RSV, age 30, pregnancy unknown → `not_indicated` plus "pregnancy not entered". The PR chose this on purpose ("Choices to check"). It conflicts with the -1 rule above and should be `information_missing`.
- The same path applies to `risk_group` at -1 (e.g. immunodeficiency unknown), which is why the zoster-at-55 case was deferred.

Fix: in `evaluateIndication`, when nothing matched and any indication rule (`exposure`, `pregnancy_window`, `risk_group`, `age_range`) is at `-1`, return a state that gives `information_missing` and the matching follow-up question. Keep `not_indicated` only when every rule is `0`. Add a test for each case above.

### 2. [important] `singleDoseStatus` is a default, not a rule

`evaluateStatus` now falls back to `singleDoseStatus` for any indicated vaccine with no schedule row. A recorded dose then gives `up_to_date` for that vaccine. A vaccine that needs revaccination but has no row yet would show `up_to_date` with no source. Make the single-dose case explicit in the rule row (e.g. a `dose_count` with `doses: 1`), or return `information_missing` when no schedule row exists.

### 3. [important] Ambiguous dates are not computed both ways in `product_transition`

`evaluateProductTransition` takes the latest reading only (`doses.flatMap(readings).sort().at(-1)`) to compute `earliest`. Guardrail 2 says ambiguous dates are computed both ways. `seriesStatus` and `intervalStatus` do this; `productTransitionStatus` does not. Use the same early/late branch and return `information_missing` when the branches disagree.

### Not blocking
- `NOT_ENCODED_TYPES` is now empty. That is correct; keep the comment.
- The test-only rows in `__fixtures__/test-kb.ts` borrow a real citation. That is fine, provided they never reach `knowledge.json` (they do not in this PR).

Re-request review after 1–3 are fixed. Then re-target the PR to `main` (it is stacked on #36, which is now merged).

## Next actions
- Open: #37 (waiting for the three fixes in `pr-37-feedback.md`). #35, #36 and #38 are merged; their reviews were removed.
