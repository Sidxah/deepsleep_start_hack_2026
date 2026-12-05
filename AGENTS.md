<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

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
