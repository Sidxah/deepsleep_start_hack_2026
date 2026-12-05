# AGENTS.md

Lovable is no longer used (decision of Sat 09:19): the app is developed locally and every change goes through a pull request to `main` (merge commits, no force push).
Project rules: `CLAUDE.md`. Current plan: `docs/superpowers/plans/2026-12-05-execution-plan.md` (task T<nn> = GitHub issue #<nn>).
Secrets: names in `.env.example`, values only in your local `.env` (never committed, never in browser code).

## Front-end shell
- All UI labels live in `src/i18n/ui.ts` with both `de` and `fr` (`satisfies` enforces it); components use `useT()`. Why: DE/FR must switch instantly and stay identical.
- Only the UI language and pharmacy canton persist (localStorage, read in `AppState` after mount). Why: privacy guardrail 6, and no SSR hydration mismatch.
- Home examples use router links and set the current translated question in AppState on click, never in search parameters. Why: navigation stays accessible and patient-like input stays in memory only.

- Serve IBM Plex font files locally and expose typography, control sizing and layout through shared CSS tokens/components. Why: all screens inherit the counter-interface design without third-party runtime requests.
- Use the shared DeepSleep SVG wordmark in the shell and an outlined DS monogram for the favicon. Why: product identity remains bilingual while team branding stays minimal.
- Consultation presentation receives operations exported by the protected facade; result screens only render its stored output. Why: UI-authored questions or verdicts would break the deterministic boundary.

- Result presentation groups only by engine-provided requested flags, compares only status/permission codes for change feedback, and keeps sheet selection and previously exported follow-up questions in AppState memory. Why: editable facts remain traceable to the facade without UI-owned medical decisions or lost answered questions.
- Result follow-up and fact-sheet reevaluation selects the facade operation by input provenance and requires a matching stored review for booklet inputs. Why: booklet corrections and unphotographed sections must never be lost through a consultation fallback.
- Content-route heads provide page-specific initial metadata; the shell updates the browser title from in-memory UI language and current route. Why: DE/FR title changes require no reload or patient URL parameters.
- Booklet presentation stores immutable review corrections in AppState, preserves explicitly entered antigens without UI mappings, and evaluates only through the facade. Why: pharmacist data entry must not become clinical interpretation.
- Patient explanations display facade LocalizedText unchanged; the local sheet language never persists, and public vaccine pages read only vaccine ID and URL language. Why: QR sharing must not expose consultation data or alter reviewed content.
