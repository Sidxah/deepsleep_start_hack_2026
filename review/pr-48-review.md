# Review: PR #48 "T20: Part A patient texts, 8 vaccines DE + FR (drafts)"

**Verdict: CHANGES REQUESTED** (blocking: 2)

Branch `claude/project-thread-zxkill-t20`, judged against its base `claude/project-thread-zxkill-t19` (PR #47, OPEN, not merged). That base sits on t18 (PR #46, OPEN, not merged). The diff against t19 is 22 files.

## Results (worktree at origin/claude/project-thread-zxkill-t20, detached)

| Check | Result |
|---|---|
| `bun run test`, first full run | 23 files, **247 passed, 2 failed**: `src/engine/engine.test.ts` "evaluates the eight vaccines in less than 50 ms" (60.1 ms), `src/lib/engine.test.ts` "is deterministic; the measured time is kept outside the result" (67.1 ms) |
| Same two files run alone | 56/56 passed. Timing flake under parallel load; this PR changes no engine code |
| `bun x tsc --noEmit` | exit 0 |
| `bun run build` | exit 0 |
| Python | `py_compile` OK on `explainers.py`, `candidate.py`, `test_explainers.py`. Pytest NOT run (pip broken) |
| Citations (DE files) | 30 citation lines, not 39 as the PR body says. 28/30 present on the cited page. 2 (D05 p6, RSV) not checkable: my extractor cannot read D05 (encoding), so unverified, not wrong |
| i18n | No new keys in `src/i18n/ui.ts` or `answers.ts` in this PR. Nothing to check there |
| Data | 8 explainers, all `status: draft`, `reviewedBy: null`, `sideEffects: null`. UI shows the draft badge (`patient.draft`) and the fallback "Fragen Sie ihre Apothekerin..." when side effects are null. Both correct |

## Findings

1. **BLOCKING: the suite is red on the branch as run.** Two wall-clock assertions (`< 50 ms`) fail under parallel load. The PR body says `249/249`, which I did not reproduce on the first run.
   - Fix: remove the wall-clock threshold from the unit suite (keep timing in `eval/`), or use a generous bound. Re-run the full suite twice.

2. **BLOCKING: patient-facing claims with no citation and no "not sourced" marker.** Guardrail 1 says every sentence carries a source. Found in the DE texts (FR counterparts follow the same wording):
   - `pipeline/patient_texts/influenza.de.md` `whyRecommended`: "Die Grippe kann für ältere Menschen und für Menschen mit bestimmten Krankheiten gefährlich sein." No citation line covers it. Not found in D01 text.
   - `pneumococcal.de.md` `protectsAgainst`: "schützt vor schweren Infektionen durch Pneumokokken". No citation. (Same pattern in `meningococcal.de.md` and `zoster.de.md`.)
   - `dtp_booster.de.md` `protectsAgainst`: "schützt vor Diphtherie und Starrkrampf (Tetanus)" is cited only to D01 p15 "Diphtherie und Tetanus (Basisimpfung)". That is a heading, not a statement of protection.
   - Failure scenario: a patient reads a protection claim with no passage behind it, and the pharmacist cannot show where it comes from.
   - Fix: add a verbatim passage for each, or remove the sentence, or mark it in the file as "nicht belegt". Then add a test that every sentence has a citation or an explicit marker.

3. Non-blocking, RSV (`pipeline/patient_texts/rsv.de.md`): the text states the D05 age bands (75+, high risk from 65) as settled. The D01 vs D05 conflict is open in DECISIONS (D5) and CASE question 7 ("TO VERIFY"). Either add the caveat or wait for the mentor answer before the pitch. I could not verify the two D05 quotes.

4. Non-blocking: the FR files have no citations, and the tests only check that DE and FR are non-empty, not that they say the same thing. Parity rests on the French reviewer the PR asks for. Keep the "reviewedBy" requirement for the demo.

5. Non-blocking: `covid19.de.md` "Ab 65 Jahren ist das Risiko für einen schweren Verlauf höher" is supported by D01 p16 ("altersbedingt erhöhtem Risiko für einen schweren Verlauf"), but no citation line quotes it. Add that quote.

6. Non-blocking: `zoster.de.md` "Zwei Dosen im Abstand von 2 Monaten" and `tbe.de.md` "Drei Dosen ... alle 10 Jahre" are static copies of the schedules (cited to D01 p15 and p22, so sourced). They will go stale if a rule changes. Acceptable for drafts; prefer the engine's dose text later.

7. Nit: PR body says "39 passages"; the files contain 30 DE citation lines. Correct the body.

8. Nit: `dtp_booster` text covers diphtheria and tetanus only (dT, consistent with the rule). Say so in the PR so no one expects pertussis.

## Checks to re-run after the fix
- `bun run test` twice (confirm the timing tests are stable), `bun x tsc --noEmit`, `bun run build`.
- `pipeline/tests/test_explainers.py` and the validator once pip works. Expect 30 DE citations, not 39, unless the count changes.
- Re-check the RSV D05 quotes with the pipeline validator (my extractor could not read D05).
