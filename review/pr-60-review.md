# PR #60 T02: run the demo locally from the production build

**Verdict: APPROVE** (0 blocking), with the runtime check not verified here

Head `claude/project-thread-zxkill-t02` (6b8eae7), base `claude/project-thread-zxkill-t32`. Base is **#55, still OPEN, not merged** (its base #54 is also open). The PR's own diff is small (`package.json` one script, `.env.example`, DECISIONS D23), so it does not depend on the base content.

## Results

- `bun run test`: 251/251 passed (23 files).
- `bun x tsc --noEmit`: exit 0.
- `bun run build`: exit 0 (nitro preset `cloudflare-module`).
- `bun run demo:local` (wrangler dev): NOT RUN. The command that would start `npx wrangler@4 dev` was blocked by the environment's permission classifier. I did not work around it. The runtime claims in D23 (routes 200, B2 flow) are therefore unverified by me.
- Python: not applicable.

## Build output scan (`.output/`)

| Pattern | Result |
|---|---|
| `NEBIUS_API_KEY`, `ELEVENLABS_API_KEY`, `NEBIUS_MODEL`, `api.tokenfactory`, `VITE_` | 0 files |
| `process.env` / `import.meta.env` reads in output | 0 |
| `eval/cases`, `eval/gold`, `pipeline/build` | 0 files |
| Booklet names (Meier, Rochat, Furrer, Morand) and booklet image files (jpg/png/pdf/xlsx) | 0 |
| `docs/case` | 1 file: a source comment inside `.output/server/_ssr/engine-*.mjs` (path string only, no content) |
| `Impfplan`, `02_Cantonal_table.xlsx`, `04_Sources` | 6 files: quote titles and provenance file names inside `knowledge` and `kb.min` chunks (designed content of `knowledge.json`) |

No secret names or values in the output. No data-pack file is copied.

## Findings

1. Nit (not blocking): the built chunks carry data-pack file names as provenance (`"file":"02_Cantonal_table.xlsx"` in the knowledge chunk) and the `docs/case` folder name in an SSR comment. This is metadata, not pack content. Decide whether the public bundle may show pack file names. If not, strip `provenance.file` from the shipped chunk or keep it in a separate lazy file. Also check the submission ZIP rule (filtered copy without history).

2. Nit: `demo:local` runs `npx --yes wrangler@4`, which is an unpinned major and downloads from npm on first run. Pin an exact version (e.g. `wrangler@4.x.y`) and tell the laptop operator to run it once with network before the pitch (D23 already says this).

3. Nit: `.output/` holds a `package-lock.json` written by nitro. It is gitignored (`.gitignore` line 13), so nothing is committed. Keep it that way: no `package-lock.json` in the repo (CLAUDE.md).

4. Note: there is no `src/server/` or `src/routes/api/` on this branch yet, so "server code does not depend on a remote host" is true only trivially. The only `https://` strings in `src/engine` and `src/lib` are source-citation URLs in the fixture (data, not fetches). No `fetch(` in `src/engine`, `src/lib`, `src/components` or `src/routes`. Re-check once the server functions land.

5. Client bundle secret check: no `process.env`, `import.meta.env` or `VITE_` in `src` (grep). Good.

## Checks to re-run

- Run `bun run demo:local` on a machine with network. Expect `/`, `/consultation`, `/booklet`, `/explain`, `/how-it-works` to return 200 (per D23).
- Re-grep `.output` for the forbidden strings after the next build (the list above).
- `git diff origin/claude/project-thread-zxkill-t32 origin/claude/project-thread-zxkill-t02 -- vite.config.ts src` must stay empty.
