# Known issues

- **Remaining manual checks**: Live browser E2E verified Topics, Notes, Questions, Today, Mistakes, reload persistence, and 320px mobile layout with zero console errors. Clipboard image paste and file download/upload backup round-trip in the browser still need a manual check (both are covered in automated unit/IndexedDB tests).
- **Local storage scope**: IndexedDB data is scoped to the current browser profile. Export JSON backups regularly from Settings.
- **Database separation**: The React + TypeScript build uses `gate-os-react-db` and starts empty. Existing data in the old Vanilla JS `gate-os-db` is untouched and not automatically migrated.
- **Service worker / offline PWA caching**: Not yet wired for the Vite `dist/` bundle in this refactor.
- **Large attachments**: Many high-resolution screenshots can increase IndexedDB usage and JSON backup export size.

## Resolved (2026-12-24)

- Unused legacy root Vanilla JS files removed from `refactor/react-ts` (still preserved on `master` at `d6b59a8`).

- Duplicate seeded subjects under React 19 `StrictMode` (fixed via singleton `openPromise` and single `readwrite` transaction in `src/data/db.ts`; existing dev browsers created before the fix may need `gate-os-react-db` cleared once in DevTools → Application → IndexedDB).
- Today waiting summary omitted unattempted new questions even when included in the session queue (fixed in `src/views/TodayView.tsx`).
