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

- [x] Fix browser-title ownership so every route follows the UI language; router/HeadContent regression test includes the exact FR result title.
- [x] Build photo/upload, reading, cancellation, retry and demo selection.
- [x] Build immutable pharmacist review, crops, corrections and separate non-evaluated entries.
- [x] Evaluate through the facade, store review/input/result in memory and navigate to results; tested B1 correction → FR TBE booster-due card.
- [x] Add bilingual enum labels and five fictional SVG demo pages.
- [x] Run flow and safety-rule tests: 89/89 tests passed; all seven content URLs and five demo SVG paths returned HTTP 200; preview build OK.
- [ ] Verify tablet layouts at 1024×768 and 768×1024, live console and physical rear-camera behavior — blocked: preset Chromium executable missing; camera capture requires a physical tablet.
# Post-Prompt 5 fixes and Prompt 6

- [x] Fix nonzero, bbox-positioned booklet crop thumbnails.
- [x] Show all verdict cards in engine order when none is requested.
- [x] Show result follow-ups and reevaluate through the correct facade operation.
- [x] Show formatted birth date when age is absent.
- [x] Apply updated 18px base and 48px touch targets.
- [x] Verify B1 correction to 19.11.2016, all eight cards, follow-up reevaluation, change feedback and privacy in the rendered test UI (95/95 full-suite tests pass).
- [ ] Verify live tablet crops and layouts — blocked: preset Chromium executable is missing; physical rear-camera behavior requires a tablet.
- [x] Approve the Prompt 6 patient-explanation plan.
- [x] Build patient explanations with unchanged facade texts, local DE/FR, QR and read-aloud placeholder.
- [x] Build the anonymous single-vaccine page and A4 print presentation.
- [x] Test patient flow, language isolation, QR privacy and native print invocation; 105/105 tests pass, all content URLs respond successfully, preview build OK.
- [ ] Verify live tablet layouts and A4 print output — blocked: preset Chromium executable missing; no live browser or PDF capture completed.
- [ ] Replace supplied Part A draft placeholders with reviewed text — blocked: content belongs to the protected facade/knowledge lane, not the front end.
