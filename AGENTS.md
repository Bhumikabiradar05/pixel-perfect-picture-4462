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
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.

<!-- LOVABLE:END -->

## Architecture

- Signed-in pages live under `src/routes/_authenticated/_workspace/`: the outer layout owns the session gate, the inner one the navigation and the running analysis, so an analysis survives page changes.
- AI output is never shown or stored raw. It passes through `groundAnalysis` in `src/lib/brief/grounding.ts`, because evidence rules must hold even when the model ignores its prompt.
- Analysis is a streaming route (`src/routes/api/analyze.ts`), not a server function: long model calls need progress and an open connection. Other reads and writes are server functions in `src/lib/projects.functions.ts`.
- One `projects` row holds a whole brief as JSON; dashboard counts are generated columns, so they can't drift from the saved data.
- Both exports and the on-screen brief render from `briefDocument` in `src/lib/brief/document.ts`, so they always agree.
