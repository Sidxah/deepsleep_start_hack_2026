# PR #49 review: T24 update agent proposes, a human applies

Head `claude/project-thread-zxkill-t24` (d6bc365), base `claude/project-thread-zxkill-t20`. **Base not merged** (t20 is not in main; #48 is open). Diff reviewed against its base.

## Verdict: CHANGES REQUESTED (2 blocking)

## Results
- `bun run test`: first run 248/249, one failure `src/lib/engine.test.ts:133` "expected 130.4 to be less than 50" (timing assertion, flaky under load). Rerun: **249/249**.
- `bun x tsc --noEmit`: clean.
- Python tests (`kb:test`): **not run** (pip broken, no `pipeline/.venv`). Test file `pipeline/tests/test_update.py` reviewed by reading only.
- Network: none in `pipeline/navkb/update.py`. `kb:apply` requires `--by`, does not check that the approver is a person.

## Blocking findings

1. **Path traversal with `rmtree` on `--date`.** `pipeline/navkb/update.py:159-161` (`propose`): `folder = root / f"{date}-{doc}"`, then `shutil.rmtree(folder)` if it exists. `date` comes from `--date` (line 256, `parser.add_argument("--date")`) with no format check. Scenario: `bun run kb:update --doc T01 --file x.xlsx --date ../../..` resolves to a sibling directory ending in `-T01` outside `pipeline/updates/` and deletes it, then writes into it. Confirmed by path join (`pipeline/updates/../..-T01`). Fix: accept only `^\d{4}-\d{2}-\d{2}$` in `main` and in `propose`; check that the resolved folder is under `UPDATES_DIR`.

2. **Stale proposal silently reverts other changes.** `pipeline/navkb/update.py:210-226` (`apply`): the candidate is a whole-file snapshot built from the knowledge.json seen at propose time, and `apply` only checks `status == "proposed"`. Scenario: propose A and B from the same base; apply B (B's permission changes land); apply A. A's candidate overwrites `knowledge.json` and B's changes are gone, while the changeLog records both. Fix: store the sha256 of `KNOWLEDGE_JSON` in `proposal.json` at propose time and refuse `apply` on mismatch, or rebuild the candidate inside `apply`. Add a test: propose A, propose B, apply B, apply A must be refused.

## Non-blocking findings

3. `--cases` can make the safety gate pass without a trace (`update.py:260`, `_eval` at line 66-70). The gold cases are replaced and the proposal records only pass counts. The demo does exactly this (16/16 after `--cases`). Fix: record the hash (or a diff) of the cases directory in `proposal.json` and in `PROPOSAL.md`.
4. The copy of the data-pack table lives in `pipeline/updates/<date>-T01/incoming/` (gitignored, not in the `git archive` path). CLAUDE.md forbids copies of `docs/case/data/` outside the pack. Recommend deleting `incoming/` after apply, or documenting it in the skill.
5. After an apply, `kb:build` reverts the update (documented in the skill). `knowledge.json` can then no longer be rebuilt from the pack, and `kb:test`'s rebuild check fails until the pack is replaced. Note this in DECISIONS.md.
6. `NAVKB_CANTONAL_TABLE` (`pipeline/navkb/paths.py`) changes the default table for every command in the process, including `kb:build` and `kb:validate`, if it is set in the environment. Low risk; scope it to the child process only.
7. `_eval` (line 70) ignores the return code of `bun eval/run.ts` and has no timeout. A missing report is reported as an error, which is acceptable.
8. The flaky timing test `src/lib/engine.test.ts:133` (`< 50 ms`) fails under load. Consider a generous budget or a median over runs.
9. `approvedBy` (free text, from `--by`) is written into `knowledge.json`. Fine for the team, but it is a person's name in a public repo.

## Checks to re-run
- `bun run test` (run twice, check the timing test).
- `bun run kb:test` and `kb:validate` in an environment with `pipeline/.venv` (not run here).
- `bun run kb:update --doc T01 --file <copy> --date ../../x`: must be refused (after fix 1).
- Propose A and B, apply B, apply A: must be refused (after fix 2).
- `git check-ignore pipeline/updates/x` returns a match.
