# GATE OS Agent Instructions

Read this file and the relevant documents under `docs/` before changing the app. Product goal: improve GATE preparation, not add software for its own sake.

## Product and architecture

- Local-first, offline-capable, fast, low-maintenance. No AI integrations or recurring service costs.
- Vanilla HTML/CSS/JS; `app.js` owns UI, `db.js` persistence/export, `styles.css` presentation. Keep application rules deterministic and independent of rendering.
- IndexedDB is authoritative for structured records and file blobs. Never silently discard imported source files. JSON archive includes attachments as data URLs.
- IDs are stable UUIDs; timestamps are ISO strings. Add schema changes with backward-compatible migration/default handling.
- Main navigation only exposes working sections. Do not imply that planned roadmap features exist.

## Standards

- Prefer small focused edits and native browser APIs. Avoid dependencies unless a concrete MVP need justifies them.
- Escape user-provided text before inserting into HTML. Validate imported archives and attachment sizes/types.
- Support keyboard use, visible focus, responsive layout, and reduced-motion preferences.
- Use no remote APIs, fonts, analytics, or AI services.
- Keep taxonomy data-driven. Preserve attempt history.

## Continuation and verification

- Inspect repository status before edits; do not overwrite user work.
- Run the app locally and exercise key flows after changes. Do not claim an unverified capability.
- Update `docs/IMPLEMENTATION_PLAN.md`, `docs/CHANGELOG.md`, `docs/KNOWN_ISSUES.md` and any affected authoritative document.
- Checkpoint only when asked; do not assume permission to commit.
