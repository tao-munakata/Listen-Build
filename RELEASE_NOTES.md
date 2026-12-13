# Release Notes

## v0.4.0 - 2026-12-14

- Project delete now archives the project's vault folder to `vault/_archive/{slug}-{timestamp}/`
  instead of leaving it in `vault/projects/`; delete is aborted if the archive move fails.
- Delete confirmation dialog explains the archive behavior; `DELETE /api/projects/{projectRef}`
  returns `archivedTo`, also recorded in the `project.delete` audit log.
- New project slugs avoid existing vault folders, so old files never mix into a new project.
- Added `scripts/archive-orphan-vaults.js` (dry run by default, `--apply` to archive orphan folders).
- `npm run check` now runs in a temporary sandbox and never touches production data.
- Development process: adopted Spec Kit (Claude Code + Codex), constitution v1.0.0, `AGENTS.md`.

## v0.3.0 - 2026-06-23

- Added due date and owner fields to entries.
- Sprint board view in Today tab: overdue / in-progress / next columns, sorted by due date.
- Inline date picker and owner input on every entry card (auto-saves on change).
- Added project delete button in sidebar (removes project, entries, and inbox).

## v0.2.0 - 2026-05-12

- Added Gemini API integration and model auto-discovery.
- Added Webhook capture endpoints and browser-extension scaffold.
- Added Inbox AI整理, Gemini reclassification, and high-confidence routing.
- Added Audit, Search, CHANGELOG, Design Docs, Git, Scrum, and Today tabs.
- Added Scrum recommendations and action buttons.
- Added entry status updates:
  - 対応中にする
  - 完了にする
  - 未着手に戻す
- Added `PATCH /api/entries/{entryId}`.
- Added daily workflow view for 未処理Inbox, 対応中, and 次にやる候補.
