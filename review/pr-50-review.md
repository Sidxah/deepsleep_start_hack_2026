# PR #50 review: T23 cite pharmaSuisse conflict values from D04 at the source

Head `claude/project-thread-zxkill-t23` (f502042), base `claude/project-thread-zxkill-t24` (= #49). **Base not merged** (#49 is not in main and has 2 blocking findings). Diff reviewed against its base. This PR can only land after #49.

## Verdict: APPROVE (diff-level, 0 blocking). Merge only after #49 lands and the re-checks below pass.

## Results
- `bun run test`: first run 248/249 with one unidentified failure (not captured; likely the same timing flake as #49). Two reruns: **249/249**.
- `bun x tsc --noEmit`: clean.
- Python (`kb:test`, `kb:validate`): **not run** here (no `pipeline/.venv`, pip broken). The author reports `kb:test` 163 passed.
- Knowledge base checks, by script on `src/knowledge/knowledge.json` at the PR head:
  - 208 cantonal permissions, 26 cantons, 108 conflicts (same counts as before).
  - All 7 D04 permission-label values now cite `docId D04`, `page 1`, with the legend quote: Allowed → "erlaubt", Not in cantonal list → "nicht erlaubt", Follow-up doses only → "* Nur Folgeimpfungen erlaubt". 0 mismatches.
  - The base's knowledge.json had those values cited from T01 (cell). Changed as intended.
- Verbatim check: `pipeline/navkb/validate.py` `check_citation` (~line 173-206) checks every conflict value's citation against the PDF text (`quote not found verbatim on D04 p1`). I could not run it (no PDF text tool here: `pymupdf` missing, `pdftoppm` missing). **TO VERIFY: `bun run kb:validate` must pass on the PR head.**
- Python: no new file writes or paths in this diff (`conflicts.py` only builds citations). No traversal.

## Blocking findings
None.

## Non-blocking findings

1. `pipeline/navkb/conflicts.py:61-66` (`PHARMASUISSE_LEGEND`): the quotes are typed by hand. The only check that proves they are on D04 page 1 is `validate.py`'s verbatim check. `tests/test_conflicts.py` (`LEGEND_QUOTES`) compares against the same constants, so it cannot catch a wrong quote. Failure scenario: if D04's legend prints "nicht erlaubt" in another form (e.g. with a different hyphen or capital), the validator fails at build time, not the test. Confirm by running `kb:validate` (see checks).
2. `"erlaubt"` is a single word. A verbatim match on page 1 passes if the word appears anywhere on that page, even outside the legend. Weak quote. Prefer the full legend line that defines the label.
3. `conflicts.py:137` raises `ConflictError` when a label has no legend entry, so the build stops. Good. Keep it.
4. `knowledge.json` (175 changed lines) is a rebuilt artifact. Its diff is only citations, which matches the PR description. Fine.
5. The `kb:test` rebuild check depends on the pack state; this is the same caveat as #49 finding 5.
6. `test_every_pharmasuisse_permission_value_is_cited_from_the_d04_legend` asserts the constants, not the PDF. OK as a regression test, but say so in the test docstring.
7. Flaky test (see Results). Not caused by this diff.

## Checks to re-run
- `bun run kb:validate` and `bun run kb:test` on the PR head, with `pipeline/.venv`. Expect 0 citation issues.
- `bun run test` twice (timing flake).
- Open the NE pneumococcal card in DE and FR: the pharmaSuisse citation still shows D04 p1 "erlaubt" and the same URL.
