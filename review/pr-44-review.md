# PR #44 review: T16 COVID-19 rule rows

**Verdict: CHANGES REQUESTED** (2 blocking)
Head `claude/project-thread-zxkill-t16` (d446e0a). Base `claude/project-thread-zxkill-t26` (PR #43, OPEN, not merged). Reviewed diff: `origin/claude/project-thread-zxkill-t26..origin/claude/project-thread-zxkill-t16`.

## Results (worktree at origin/head, bun install ok)
- `bun run test`: 20 files, 232/232 passed (exit 0). Matches PR body. Timing test passed in 4 runs.
- `bun x tsc --noEmit`: exit 0.
- `bun run eval`: exit 0, 11/16 cases, 30/38 fields, safety errors 0, DE/FR identical 16/16. Failing cases are TBE/RSV/meningococcal, out of this PR's scope (02, 05, 06, 07, 10).
- Python (`kb:test`, pytest, validator): NOT run. pip is broken and there is no pipeline venv. Quote check done separately (below).
- Secrets scan of diff: nothing.

## Quote and source check
- Read D01 p16, p29, p30 and D02 p17-18 with ghostscript (text in memory only, nothing copied). Quotes present on the cited pages (some split across columns; checked by reading the page text): COV.REC.AGE65, COV.REC.RISK_COMPLICATIONS, COV.INTERVAL, the COV.OKP rows, numbers "6 Monate", "65", "16".
- The scripted matcher misses some quotes only because of column breaks and hyphenated line ends, not because the wording differs.

## Findings

1. **BLOCKING. Risk flags broader than the cited passage give a firm "due".** `pipeline/proposals/covid19.jsonl` COV.REC.RISK_COMPLICATIONS, `knowledge.json` same id. The tier uses `chronic_lung_disease == yes` and `chronic_heart_disease == yes`, at any severity. D01 p29 lists only "COPD GOLD II-IV", "unkontrolliertes, insbesondere schweres Asthma", "Lungenemphysem"-type conditions and "Herzinsuffizienz NYHA II-IV" style severities. Probe (temporary test, deleted): 40-year-old, chronic lung disease, NE, last dose none -> `status=due`, `permission=pharmacy_may_vaccinate`, coverage `not_covered`. A patient with mild asthma gets "due" with a citation that does not describe them. The PR body discloses this ("broader than the D01 list"), but the card still states a firm verdict. Fix: encode severity or return `information_missing` with a "check" pointer until the pharmacist confirms the severity.

2. **BLOCKING. Pregnancy rows contradict the source.** Two parts:
   - `COV.OKP.RISK.PREGNANT` (`knowledge.json`) has `setting: "pharmacy_without_order"`, but its own note says "Pregnancy needs a medical order (D03)", and D03 p4 says vaccinations of pregnant women "sollen ärztlich angeordnet werden". The row's setting is therefore wrong. The probe output (`covered_with_medical_order`, `doctor_needed` for NE) is correct only because of a separate restriction (`evaluate.ts` overlay at line 62 and the medical-order rows). If that restriction ever goes, the row would show "covered without order".
   - The risk tier for pregnancy (`COV.REC.RISK_COMPLICATIONS`) and `COV.OKP.RISK.PREGNANT` apply to any pregnancy. D01 p29 says "Schwangeren Frauen (2. oder 3. Trimester)" and D02 p17 says "ab dem 2. Trimenon". A first-trimester pregnancy is therefore shown as indicated/covered, which the sources exclude.
   Fix: set the setting to the medical-order value (or drop the row so the D03 trigger alone applies), and encode the trimester (or return `information_missing` when the trimester is unknown).

3. **Non-blocking, medium. `confirmed_infection` is not evaluated.** `COV.INTERVAL` lists `sinceEvents: ["last_dose_same_vaccine", "confirmed_infection"]` (D01 p30: 6 months after the last dose or a confirmed infection). The engine has no infection input (grep of `src/engine` and `src/lib/contracts.ts`: only the type). The due date is therefore computed from the last dose only. A recent confirmed infection would make the card say "due" too early. Fix: ask a follow-up ("confirmed COVID-19 infection since the last dose?") or show `information_missing` when the interval depends on an infection the engine cannot see.

4. **Nit.** `eval/out/test-score.json` is a generated file committed by the PR. The PR body says to run `kb:build` afterwards. Consider not tracking it.

5. **Nit.** All 12 rows are `reviewStatus: "validated"` with `reviewedBy: null` (pipeline validation only). That matches the project rule for #21, but the engine badge "rule not yet reviewed" must stay on for these cards.

6. **Nit.** Spring interval "idealerweise zwischen Mitte Oktober und Dezember" is cited on COV.INTERVAL but not encoded (no seasonal row). Acceptable as the PR says, but the card should not state a "due from" season.

## Checks to re-run
- `bun run test` (3 times, the timing test is load sensitive), `bun x tsc --noEmit`, `bun run eval` (expect 11/16 unchanged or better, 0 safety errors).
- Probe after fix: pregnant 30 NE with unknown trimester -> not "covered"; 40 with mild lung disease -> `information_missing`, not "due".
- `kb:test` and `kb:validate` on the Python side (not run here).
