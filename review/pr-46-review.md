# PR #46 review: T18 RSV rule rows

**Verdict: CHANGES REQUESTED** (4 blocking)
Head `claude/project-thread-zxkill-t18` (c007bd7). Base `claude/project-thread-zxkill-t17` (PR #45, OPEN, not merged). Reviewed diff: `origin/claude/project-thread-zxkill-t17..origin/claude/project-thread-zxkill-t18` (cumulative with #44 and #45 excluded, so only the RSV commit).

## Results (worktree at origin/head, bun install ok)
- `bun run test`: 22 files, 245/245 passed (exit 0). Matches PR body.
- `bun x tsc --noEmit`: exit 0.
- `bun run eval`: exit 0, 15/16 cases, 37/38 fields, safety errors 0, DE/FR identical 16/16. The one failing case is 06 (meningococcal, not encoded until T19), out of scope.
- Python (`kb:test`, pytest): NOT run (pip broken, no venv).
- Secrets scan of diff: nothing.

## Source check (D05 p4, p6-7; D01 p10; D02 p21)
- RSV.REC.AGE75: "Als ergänzende Impfung für alle Personen ab 75 Jahren." (D05 p6). Matches `minAgeYears: 75`, one dose.
- RSV.REC.RISK: D05 p6 tiers (65-74 high risk; 18-64 very high risk) match `minAgeYears`/`maxAgeYearsExclusive`. The 18-64 tier sets `referToDoctor: true` (D05 p6). Match.
- RSV.REC.PREGNANCY: "Die Impfung soll zwischen Schwangerschaftswoche (SSW) 32+0 und 36+0 verabreicht werden, wenn der errechnete Geburtstermin zwischen Anfang Oktober und Ende März" (D01 p10). Week 32-36 matches the params. The due-month window is in the passage but not encoded (`dueDateMonths: null`), see finding 4.
- RSV.OKP.ADULTS_EXCLUDED: "Keine Kostenübernahme der RSV-Impfung für erwachsene Personen ... ausser für schwangere Personen in der 32 0/7–36 0/7 Schwangerschaftswoche" (D02 p21). Match for adults. The pregnancy exception is in the same passage (see finding 3).

## Findings

1. **BLOCKING. A pregnant patient with the week not entered gets a firm "not indicated".** `src/engine/recommendation.ts` (`evaluateStatus`, `not_indicated` branch): `pregnancyOpen` only adds `extraReasons`; the status stays `not_indicated`. Probe (temporary test, deleted): 30 years, ZH, pregnant = yes, no week -> `status=not_indicated`, `permission=medical_order_needed`. The code comment says "the card says so instead of a silent no", but the status is still a firm no. The rule "missing fact -> information missing" is broken. Fix: when a pregnancy_window row has `applies === -1` and nothing else matches, return `information_missing` with the "pregnancy week not entered" reason.

2. **BLOCKING. Pregnancy coverage row ignores the source's week window and states the wrong setting.** `RSV.OKP.PREGNANCY`: `whenAll: pregnant == yes` only, `setting: "pharmacy_without_order"`. D02 p21 covers pregnancy only at 32 0/7–36 0/7 weeks with a due date Oct–March. The note says "Pregnancy needs a medical order (D03)", and D03 p4 says vaccinations of pregnant women "sollen ärztlich angeordnet werden". The probe output (`covered_with_medical_order`) is safe only because of the permission overlay. Fix: encode the week window (or require the week before the coverage applies) and use the medical-order setting.

3. **BLOCKING. Risk tiers use flags, not the source thresholds.** `RSV.REC.RISK` tiers: `chronic_heart_disease == yes` and `chronic_lung_disease == yes` and `copd == yes` and `asthma_severe == yes`, at any severity. D05 p7 gates them: heart failure NYHA II (high risk) / NYHA III (very high risk); COPD GOLD 1-3 with conditions; the PR notes "Table 3 severity thresholds are not held by the flags". Probe: 70 years, NE, chronic heart disease, no vaccine given -> `status=due`, `permission=doctor_needed`. A mild heart condition is shown as "due" with a citation that does not match. Fix: encode the severity fact, or return `information_missing` until the pharmacist confirms the stage.

4. **BLOCKING. The due-month window of the pregnancy row is not encoded.** `RSV.REC.PREGNANCY` params: `dueDateMonths: null`. D01 p10 and D02 p21 limit the indication to a due date from October to March. The evaluator already supports `dueDateMonths` (`src/engine/rules/pregnancy-window.ts`). With null, a pregnant patient at week 34 with a June due date is shown as "indicated" (for a season outside the source). The PR says "not checked (no digits for the validator)", but the validator reads numbers in params, and the month list is a param, not a digit in the quote. Fix: encode the window, or return information missing when the due date is unknown. Note: the validator checks numbers in params against the quote, so a month list `[10, 11, 12, 1, 2, 3]` would be rejected as written. The author needs either a validator rule for month ranges or a quote-backed encoding; this is a design point, not a one-line change.

5. **Nit.** `RSV.OKP.ADULTS_EXCLUDED` has `setting: "not_covered"` with `whenAll: pregnant != yes`. Correct for D02 p21, but a child or adolescent would also fall into this row (no age guard). Only matters if the coverage layer is ever evaluated under 18; add an age guard for clarity.

6. **Nit.** Same generated `eval/out/test-score.json` in the diff (see #44/#45). `pipeline/review/queue_rsv.csv` is new and not reviewed by a human.

## Checks to re-run
- `bun run test` (3 times), `bun x tsc --noEmit`, `bun run eval` (expect 15/16, 0 safety errors).
- Probes after fix: pregnant 30 ZH with week unknown -> `information_missing`; pregnant 34 weeks, due June -> not indicated; 70 with mild heart disease -> `information_missing`, not "due".
- `kb:test` and `kb:validate` on the Python side (not run here).
