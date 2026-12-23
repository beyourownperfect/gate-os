# Decisions

## 2026-12-23 — static local-first foundation

**Decision:** use dependency-free browser JavaScript, IndexedDB, and a service worker. **Reason:** repository was empty; core use should work offline and avoid service costs. **Consequence:** users must export backups and use localhost/HTTPS for PWA capabilities; cross-device sync is deferred.

## 2026-12-23 — source-preserving note packages

**Decision:** group multiple file blobs under one visual-note record. **Reason:** PDF and editable source belong together. **Consequence:** archive exports include file bytes and may be large.
