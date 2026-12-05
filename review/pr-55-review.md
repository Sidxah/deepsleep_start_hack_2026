# PR #55 T32: auto-approve mode, published as "not reviewed"

**Verdict: CHANGES REQUESTED** (2 blocking)

Head `claude/project-thread-zxkill-t32` (b9e27ed), base `claude/project-thread-zxkill-t31`. Base is **#54, still OPEN, not merged**; this review diffs against t31 as asked. Reviewed by reading the diff, not against a merged t31.

## Results

- `bun run test`: 1 failed / 250 passed on the first run. The failure is `engine.test.ts > is deterministic; the measured time is kept outside the result`: `expected 54.8 to be less than 50`. Rerun: 251/251 passed. Flaky timing assertion, not caused by this diff.
- `bun x tsc --noEmit`: exit 0.
- Python tests (`pipeline/tests/test_update.py`): NOT RUN. pip is broken in this environment.

## Findings

1. **BLOCKING: no UI label for auto-applied versions.** `src/lib/engine.ts:72` `isUnreviewedVersion()` is exported, but nothing in `src/components`, `src/routes` or `src/i18n` calls it (grep). The only visible trace is the raw string `...+auto` in the version text (`ConsultationWorkspace.tsx`, `consultation.tsx`, `result.tsx` show `knowledgeVersion`). The D22 entry says the banner is "front-lane work, not in this change". The requirement "visibly labelled not reviewed in the UI" is therefore not met by this PR. Failure: a machine-applied version reaches the counter with no visible "not reviewed" notice. Fix: wire the banner (DE + FR) in this PR, or keep the flag unmerged until the banner lands.

2. **BLOCKING: auto mode trusts stored test results, not a re-run.** `pipeline/navkb/update.py:220-228`: `apply(auto=True)` checks `proposal["testsAfter"]` (a JSON field in the proposal folder). It does not re-run the gold tests on `candidate/knowledge.json`, and does not check that the candidate still matches what was tested. Failure: someone edits `candidate/knowledge.json` after `propose` (or edits `testsAfter` in `proposal.json`), then runs `kb:apply --auto`. The rule change is published as "+auto" with a green claim it did not earn. The approval label is still correct (`approvedBy` null, changed rules `validated`), but the only machine gate in auto mode is unverified. Fix: re-run `eval/run.ts` against the candidate inside `apply(auto=True)` (or hash the candidate at propose time and compare), and refuse on mismatch.

3. Nit: the flag default is OFF and correct. `--by` and `--auto` are a required mutually exclusive group (`update.py:289-291`), and `apply(auto=False)` is the default. Verified by reading. No default-on path.

4. Nit: `engine.test.ts` timing assertion (`toBeLessThan(50)`) failed once at 54.8 ms. Make it deterministic (larger bound, or measure only in the demo script). Also affects #57 and #60, which inherit the file.

5. Nit: `_eval` (`update.py:66-70`) ignores the subprocess return code and only checks that `report.json` exists. A failed eval run with a stale report would be read as the result.

## Checks: what passes

- Changed rules are set to `reviewStatus "validated"`, `reviewedBy null`, `reviewedAt null` on auto apply (`update.py:233-236`). Test `test_auto_mode_marks_changed_rules_validated_not_approved` covers it. Good.
- `approvedBy` is null for auto. The DE/FR summary says "nicht geprüft" / "non vérifiée". Good.
- Safety-error refusal is kept for auto mode.

## Checks to re-run after fixes

- `cd pipeline && pytest tests/test_update.py` (on a machine with working pip)
- New test: edit `candidate/knowledge.json` after propose, then `apply(auto=True)` must refuse.
- `bun run test` twice (timing test)
- Browser check: an auto-applied version shows the DE and FR banner on consultation and result.
