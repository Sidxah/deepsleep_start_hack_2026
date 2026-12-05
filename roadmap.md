# Swiss pharmacy restyle

- [x] Locally served IBM Plex fonts and shared control styling.
- [x] Compact shell and Home, preserving navigation and state.
- [x] DeepSleep wordmark and bilingual footer.
- [x] Global tokens and DS favicon.
- [x] Behaviour tests and browser verification.
- [x] Four Home screenshots: DE/FR, landscape/portrait tablets.

# Consultation

- [x] Approve the consultation implementation plan.
- [x] Receive the protected UI facade `src/lib/engine.ts` and its dependencies.
- [x] Build bilingual basic facts, parsed-question states and engine-driven follow-ups.
- [x] Connect in-memory consultation evaluation and navigation to `/result`.
- [x] Display facade-produced consultation results on the result page (additional user request).
- [x] Test the specified example, language switching, privacy, refusal, retry and age/date input limits (56 tests pass overall).
- [ ] Verify live tablet layouts and browser console at 1024×768 and 768×1024 — blocked: the sandbox's preset Playwright executable is missing; no browser run completed.

# Complete Prompt 4

- [x] Approve the result-page completion plan.
- [x] Complete citation popovers, conflict/doctor banners, verdict details and requested grouping.
- [x] Add fact-editing Sheet, facade reevaluation, changed tags and patient-sheet selection.
- [x] Remove duplicate follow-up explanation and make content-page titles follow DE/FR.
- [x] Run focused tests and verify the exact age-67 NE question → ZH sheet flow in the simulated UI.
- [ ] Verify live tablet layouts, screenshots and console at 1024×768 and 768×1024 — blocked: the preset Chromium executable is absent; no live browser verification completed.

# Prompt 5 — Booklet

- [ ] Fix browser-title ownership so every route follows the UI language.
- [ ] Build photo/upload, reading, cancellation, retry and demo selection.
- [ ] Build immutable pharmacist review, crops, corrections and separate non-evaluated entries.
- [ ] Evaluate through the facade, store review/input/result in memory and navigate to results.
- [ ] Add bilingual enum labels and fictional SVG demo pages.
- [ ] Run flow and safety-rule tests; check tablet layouts if the preset browser becomes available.