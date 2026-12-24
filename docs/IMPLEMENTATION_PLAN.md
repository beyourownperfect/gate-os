# Implementation plan

## Baseline

Started from clean Git commit `d6b59a8` (**Checkpoint Vanilla JS study system for handoff**). Work performed on branch **`refactor/react-ts`** so `master` remains untouched as the reference checkpoint.

## React + TypeScript refactor phases

- [x] Phase 1 — Inspect repo, docs, and source files; create `refactor/react-ts` branch.
- [x] Phase 2 — Set up Vite + React 19 + TypeScript + Vitest shell, notebook tokens, dot-grid paper, and responsive sidebar/bottom navigation (Topics first on launch; navigation hidden in sessions).
- [x] Phase 3 — Implement IndexedDB repository (`gate-os-react-db`), transactional question/topic deletes, and validated JSON backup/restore (version 2, compatible with version 1) with attachment data URLs.
- [x] Phase 4 — Implement Topics, topic detail view, concept notes with safe Google Sites links, edit/delete, and distinct `noteRevisions` outcome history (`Left incomplete` / `Complete revision done`).
- [x] Phase 5 — Implement screenshot-first Questions CRUD with single paste listener, drag-drop, individual screenshot removal, remembered subject/topic/type, `Save and add another`, `Ctrl+Enter`, `Escape`, and thumbnail listing.
- [x] Phase 6 — Implement Today queue (including due concept notes), 15/25/50-minute duration choice, 4 completion dots, fullscreen study session (MCQ/MSQ/NAT + self-marking, 1/3/7/21/45 schedule, one-tap mistake cause, optional *"Next time I will…"* recall card, real 5-minute break timer), and grouped Mistakes retry view.
- [x] Phase 7 — Add focused unit and IndexedDB integration tests (Vitest + `fake-indexeddb`) and update authoritative docs.
- [x] Live browser E2E verification pass (desktop + 320px viewport, topic autofocus/CRUD, note create/edit + safe new-tab link attributes, question CRUD, Today session + wrong answer + one-tap mistake cause, concept-note revision incomplete/complete counts & history, Mistakes grouping, and refresh persistence).
- [ ] Remaining manual checks: clipboard screenshot paste event and file download/upload backup round-trip in a desktop browser.

## Verification notes

- Automated: `tsc --noEmit`, `vite build`, and `vitest run` (20 tests including concurrent `openDatabase()` StrictMode seeding safety).
- Live browser E2E at `http://127.0.0.1:5173/` caught and led to fixes for:
  1. Duplicate seeded subject chips under React 19 `StrictMode` (fixed via singleton `openPromise` + single `readwrite` transaction with deterministic default IDs in `src/data/db.ts`).
  2. Today waiting summary omitting unattempted new questions (fixed in `src/views/TodayView.tsx`).
