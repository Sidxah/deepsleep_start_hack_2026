# PR #54 review: T31 source watcher detects new versions, proposes, notifies

Head `claude/project-thread-zxkill-t31` (bc6c230), base `claude/project-thread-zxkill-t23` (= #50). **Base not merged** (#50 and #49 are not in main). Diff reviewed against its base.

## Verdict: CHANGES REQUESTED (2 blocking)

## Results
- `bun run test`: **249/249** (no TS change in this diff, only a `package.json` script).
- `bun x tsc --noEmit`: clean.
- Python (`kb:test`, `test_watch.py`): **not run** (pip broken). Tests read by hand: they use a local `127.0.0.1` HTTP server, no real network.
- Network calls, all in `pipeline/navkb/watch.py`, run only from `kb:watch` (not in `build`, `eval` or the app; verified in `package.json`):
  - `_fetch` (line 49-52): GET to 25 official hosts, `timeout=30`, no size cap.
  - `_notify` (line 55-62): POST to `NAVKB_WATCH_WEBHOOK` (a secret URL, read from env only, never printed) when a source changed or failed.
- `knowledge.json` is never written by this code (checked: no write to `KNOWLEDGE_JSON`; `update.propose` writes only under `pipeline/updates/`).
- Watchlist content: 25 entries (D01-D05, 20 cantons), matching the knowledge.json sources with an https URL.

## Blocking findings

1. **Unattended outbound traffic by default.** `pipeline/navkb/watch.py:127-152` (`main`): without `--once` the function loops forever with `--interval` default 3600 (line 131). `bun run kb:watch` with no flag starts a background loop that GETs 25 external hosts every hour and, if the webhook is set, POSTs to Slack on each change, with no per-run OK. This breaks "nothing external without the user's OK". Fix: make `--once` or `--interval` required (no default loop); print the list of hosts before the first request.

2. **Path traversal in the write of fetched content.** `watch.py:110` (`target = incoming / item["id"] / name`). `item["id"]` (from `pipeline/sources/watchlist.json`, rewritable by any PR that edits it) and `name` (last URL segment) are not validated. Scenario: a watchlist entry with `"id": "../../../somewhere"` makes `kb:watch --once` write the remote body (and create folders) outside `pipeline/build/incoming/`. Fix: accept ids only from `^(D0[1-5]|CANTON_[A-Z]{2})$` and use a fixed file name (e.g. `source.bin`) or a checked name.

## Non-blocking findings

3. `watch.py:52` (`_fetch`): `response.read()` loads the whole body with no limit. A huge response exhausts memory. Cap the read (e.g. 50 MB).
4. `watch.py:110-123` and `123` (watchlist save only at the end of `watch_once`): if `_notify` raises (webhook down, line 119, no try/except), the function stops before `watchlist.write_text`. Baselines of earlier changed sources in the same pass are lost, and the next pass notifies them again. In loop mode a single webhook error ends the watcher. Fix: try/except around `_notify`; save each item's sha256 right after its notification.
5. `pipeline/sources/watchlist.json` holds sha256 state and is committed. Each `kb:watch --once` rewrites a tracked file and dirties git. Keep state out of git, or document the commit rule.
6. `CANTON_TI` URL (watchlist, from knowledge.json sources): `https://www4.ti.ch/.../Rendiconto_OFCT_2024.pdf`. "Rendiconto" looks like an annual financial report, not a vaccination text. A change in it would notify, and a real TI change would be missed. TO VERIFY the source URL in knowledge.json (not fetched here).
7. D05 URL is an HTML article page (`bag-bulletin-2026-1-36`): any page change notifies. D21 already says so; hash the PDF link instead, as D21 suggests.
8. The notification has local paths (`display(folder)`). Harmless, but the webhook is external. Keep it to ids and counts if the channel is shared.
9. `watch.py:55-62`: a failing webhook raises a traceback. urllib errors do not print the URL today, so the secret is safe; add a test that the URL does not appear in any output.

## Checks to re-run
- `kb:watch` with no flag must not start a loop (after fix 1).
- Watchlist with `"id": "../x"` must be refused, and no file written outside `pipeline/build/incoming/` (after fix 2).
- `pipeline/tests/test_watch.py` with `pipeline/.venv` (not run here).
- A live pass from a laptop (the author's "TO MEASURE" line): confirm no `CANTON_TI` false change and the baseline count.
- `git check-ignore pipeline/build/incoming` (gitignored) and `git status` after a pass.
