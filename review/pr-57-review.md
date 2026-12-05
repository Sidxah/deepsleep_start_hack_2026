# PR #57 Booklet: a section not photographed gives information missing

**Verdict: CHANGES REQUESTED** (1 blocking)

Head `claude/project-thread-zxkill-booklet-sections` (38c5c54), base `claude/project-thread-zxkill-t32`. Base is **#55, still OPEN, not merged** (and its base #54 is also open). Diff reviewed against t32.

## Results

- `bun run test`: 1 failed / 253 passed on the first run. Failure: `engine.test.ts > is deterministic; ... ` with `expected 54.8 to be less than 50`. Same flaky timing test as #55. Rerun of `engine.test.ts`: 21/21 passed twice.
- `bun x tsc --noEmit`: exit 0.
- `bun run build` (vite/nitro): exit 0.
- Python: not applicable to this PR.

## Findings

1. **BLOCKING: the override changes the status but not the permission.** `src/engine/booklet.ts` (`withUnphotographedSections`) sets `status: "information_missing"` and clears the date, but leaves `permission` (and the medical-order layer) as computed. Probe run on the PR head, demo booklet B2 with only the TBE section marked not photographed:

   ```
   {"vaccine":"tbe","status":"information_missing","permission":"pharmacy_may_vaccinate","next":null}
   ```

   Failure: the result card says "information missing" and, in the same card, "the pharmacy may vaccinate". A pharmacist reading "may vaccinate" under "information missing" can give a dose with no history. The same happens for `influenza` and `dtp_booster` when their sections are not photographed. The engine's own rule (D18: unknown vaccination status → medical order, D9 precedence) is not applied after the override. Fix: when the override fires, set the permission to `medical_order_needed` (or `unknown`) and the medical-order layer to match, and add a test that asserts the permission, not only the status.

2. Test coverage gap. The new tests (`engine.test.ts`, 3 tests) cover only the TBE section. Not covered: `influenza` and `dtp_polio` (dTpa) mapping in `SECTION_VACCINE`, the `not_indicated` guard, and the `reason.booklet_section_not_photographed` branch (the non-TBE key, used by the two other vaccines). No test asserts the permission field (see finding 1).

3. Nit: `src/engine/booklet.ts` now imports `ref` from `@/i18n/answers`, so the pure engine depends on the i18n module. Acceptable if other engine files already do this; otherwise return a plain key and let the caller wrap it.

4. Nit: the "dose read elsewhere" test adds `influenza` to `sectionsNotPhotographed` and expects `due`. This passes only because B2 has an influenza dose elsewhere. The test name says so, but the fixture dependency is implicit. Add a comment or use an explicit fixture.

## Privacy check

- No `console.*` added in the diff or in `src/engine`, `src/lib/engine.ts`, `src/routes`, `src/components` (grep). No patient data logged.

## Checks

- Positive: the override returns early when no section is missing, keeps `not_indicated` cards unchanged, and keeps the card if a dose of that vaccine was read elsewhere in the booklet (`history.some`). Logic verified by reading and by the probe.
- Follow-up replay and fact sheet edits go through `evaluateBooklet` (`src/components/verdict/reevaluate.ts`), so the override is applied there too.

## Checks to re-run after fixes

- Probe: B2 with `sectionsNotPhotographed: ["tbe"]`, all three vaccines (tbe, influenza, dtp_booster); permission must not be `pharmacy_may_vaccinate`.
- `bun run test`, `bun x tsc --noEmit`, `bun run build`.
- Browser: booklet with TBE page missing shows "information missing" with no "may vaccinate" line, in DE and FR.
