# Implementation plan

## Phase 0 — repository inspection

Complete: repository contained only Git metadata; clean branch `master`, no existing source, dependencies, or user changes. Node/npm and Python are available.

## Phase 1 — documentation and architecture

Complete: source-of-truth docs established; chose a dependency-free static app with IndexedDB and browser service worker.

## Phase 2 — MVP

- [x] App shell, responsive design system, local persistence, editable taxonomy, PYQ CRUD/search/filter, attempt history, concept links, visual note packages, prompt, archive backup/restore.
- [x] Deterministic interval scheduling, manual due date, and revision queue.
- [ ] Full end-to-end, mobile, offline, and backup/restore checks remain. Chrome on the user machine now loads the app; the Add a PYQ modal was checked there after a refresh.

## Phase 3 — stabilise

Run targeted manual checks for CRUD, filters, attempts, scheduling, associations, attachments/viewers, archive round trip, keyboard/responsive behavior, and offline shell. Fix failures and update known issues.

## Next milestone

Use the app for several study sessions over a few days. Capture actual friction and missing needs before expanding features. Then run a focused end-to-end question → attempt → due revision → concept → visual note/link → export/restore check and review with the user.

## Phase 2 — calm daily workflow

- [x] Replaced the main navigation and home screen with a short daily session and four round indicators.
- [x] Added topic tiles, question chip filters, screenshot-first capture and full topic views.
- [x] Kept existing IndexedDB records and made Edit preserve question identity and screenshots while changing chips.
- [ ] Phase 3 review: verify 320px layout in a desktop browser; refine any remaining session and note edge cases.


- [x] Removed duplicate question screenshot paste listener so each clipboard image is attached once in Add/Edit question.

- [x] Added confirmed question deletion with transactional cleanup of dependent screenshots and study records.
