# Changelog

## 2026-12-24 — React & TypeScript refactor (`refactor/react-ts`)

- Branched `refactor/react-ts` from clean checkpoint `d6b59a8` (leaving `master` intact).
- Refactored GATE OS to Vite + React 19 + TypeScript with lean dependencies (`react`, `react-dom`) and dev tooling (`vite`, `typescript`, `vitest`, `fake-indexeddb`).
- Created isolated IndexedDB database `gate-os-react-db` (v1) with fresh empty study records so the older Vanilla JS `gate-os-db` is never cleared or modified.
- Added `noteRevisions` store and queued concept-note revisions on **Today** with **Left incomplete** / **Complete revision done** outcomes, per-note counts, and history distinct from question attempts.
- Updated deterministic question scheduling to **wrong/Guess → 1 day; Shaky → 3 days; Solid → 7 / 21 / 45 days** (capped before exam date).
- Implemented approved hand-drawn notebook design tokens (`#1D1F3B`, `#FFC31F`, `#C7361E`, `#0B6F64`, `#F6F8F4`, white), dot grid, system font fallbacks, sidebar/bottom navigation, and `320px`-safe horizontal subject chip rows.
- Implemented screenshot-first Question dialog with single paste handler, drag-drop, individual thumbnail removal, remembered defaults, `Save and add another`, `Ctrl+Enter`, `Escape`, and transactional delete cleanup.
- Implemented Mistakes grouped by subject/topic, one-tap cause selection, optional *"Next time I will…"* recall card creation, and 2-different-day clearing rule.
- Added 19 automated Vitest tests covering domain rules, backup validation, and IndexedDB screenshot/topic/backup lifecycles.
- Updated `docs/ARCHITECTURE.md`, `docs/DATA_MODEL.md`, `docs/IMPLEMENTATION_PLAN.md`, `docs/KNOWN_ISSUES.md`, `docs/CHANGELOG.md`, and `README.md`.
- Live browser E2E pass fixed two bugs: duplicate seeded subjects under React 19 `StrictMode` and Today waiting summary omitting new questions.
- Added optional GATE year quick-select chips (`2026`–`2021` + custom) in Question Add/Edit, screenshot thumbnails on Mistakes cards, and `Last backup` timestamp tracking in Settings.
- Removed unused legacy root Vanilla JS files (`app.js`, `db.js`, `study.js`, `styles.css`, `sw.js`, root `manifest.webmanifest`); reference checkpoint remains untouched on `master` at `d6b59a8`.

## 2026-12-23

- Checkpoint `d6b59a8`: Vanilla JS study system handoff (preserved on `master`).
