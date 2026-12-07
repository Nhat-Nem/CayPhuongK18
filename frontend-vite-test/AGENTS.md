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

## Imported site (Cây Phượng K18)
- The original Vite app lives in src/app and is rendered client-only by src/routes/index.tsx and src/routes/$.tsx; it routes itself on window.location. Why: faithful port of a 21k-line app without rewriting its router.
- Files in src/app with `// @ts-nocheck` came from looser compiler settings; remove the pragma when a file is reworked.
- Original images stay in public/assets because stored records reference them by file name.

- Customer-facing request errors are filtered in the presentation layer; preserve validation messages without exposing transport details or changing API behavior.
- Data-dependent home sections stay on the page even before their data loads; show a short Vietnamese loading or unavailable notice inside the section instead of hiding the section. The reviews section keeps its sample content, clearly labelled "Nội dung giới thiệu mẫu", until real featured reviews load.
- Site-wide visual refinements live in src/app/styles/polish.css, imported last in src/styles.css; fonts are self-hosted in public/fonts and aliased in src/app/styles/fonts.css under the original "Family:Weight" names. Why: the original remote font links never loaded, and one override layer keeps the legacy CSS untouched.
- Redesigned pages wrap their content in a page-scoped class with its own stylesheet (home: .rustic-home in src/app/styles/home-rustic.css, imported after polish.css). Why: new look per page without touching legacy CSS shared by other pages.
- The rustic look for all customer pages lives in src/app/styles/site-rustic.css, scoped to Shell's `<main class="rustic-site">`; header/footer colours are scoped with body:has(.rustic-site). Why: admin pages are not wrapped in that class.
- Shared customer banners use Hero without a decorative divider and edge-to-edge styling in site-rustic.css. Why: one shared presentation prevents page-specific frames from reappearing.
- Admin and staff share the compact workspace shell in AdminRoomLayout and presentation overrides in admin-rustic.css, using global rustic tokens; preserve existing route visibility and actions. Why: both roles get consistent navigation and readable tables without changing permissions or data behavior.
- Admin errors are filtered by adminMessage at presentation boundaries; menu loading failure is separate from an empty result, and category/website controls use native disclosures. Why: readable statuses and compact navigation without changing API behavior or role permissions.
- Admin login page shows preview-only "Xem thử" demo-session buttons (isPreviewHost in src/app/utils/adminAuth.ts); also temporarily on the published host plus a footer "Quản trị" link, for prototyping; remove both before real launch. Why: view admin UI without the backend.
