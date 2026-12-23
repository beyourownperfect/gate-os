# Architecture

## Current implementation

Single-page static app. `index.html` hosts navigation and modal roots; `app.js` renders views and handles interactions; `db.js` provides the IndexedDB repository and archive functions; `styles.css` defines responsive visual system. `sw.js` caches the local app shell.

## Data flow

User action → app validation → repository operation → IndexedDB transaction → refreshed view. File assets are stored as Blob records separately from note metadata. Business scheduling uses local deterministic rules and does not call a service.

## Offline and storage

IndexedDB stores subjects, topics, concepts, questions, attempts, notes, assets, settings, and review events. Localhost/HTTPS enables service worker install. Browser storage can be cleared by the user or browser; exports are the recovery mechanism.

## Future sync (planned only)

Keep repository methods as the storage boundary. A future Supabase adapter can add PostgreSQL, auth, object storage, per-record updated/deleted timestamps, and an outbox. Sync should use stable IDs, idempotent operations, server revisions, retry with backoff, and explicit conflict review for concurrent edits. Never make sync a prerequisite for local CRUD.
