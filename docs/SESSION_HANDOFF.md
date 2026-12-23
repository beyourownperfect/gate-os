# GATE OS — Session Handoff

Last updated: 2026-12-23

## Product north star

GATE OS is a personal GATE CSE 2027 study and revision workspace. Optimize for better exam performance and lower study-admin overhead, not feature count. Keep it local-first, offline-capable, quick, visually clear, low-maintenance, and independent of AI services or recurring costs. Core study workflows must remain usable without internet. Keep the implementation dependency-free unless a specific MVP need justifies otherwise.

The first release has two connected jobs:

1. A dependable PYQ and exercise-question tracker for solving, understanding, mistakes, and repeated revision.
2. A structured visual-notes library attached to concepts and related questions.

The intended learning trail is Subject → Topic → Subtopic/Concept → visual notes → related questions → attempts/mistakes → next revision. A concept should bring its notes and related questions together.

## Current working checkpoint

- Static vanilla HTML/CSS/JS app; IndexedDB is authoritative. No backend, AI calls, accounts, or external runtime services.
- Dashboard, PYQ library, subject/topic taxonomy, concept workspaces, revision queue, settings, local JSON backup/restore, and offline app shell are present.
- PYQs can be captured quickly with optional title/text, an image screenshot (file picker or paste while Add a PYQ is open), an optional Google Sites answer link, and subject/topic/type/difficulty metadata. A title is derived where possible. Linked answers open in a safe new tab.
- Screenshot blobs are stored in the local asset store indexed by question ID and are included in archive export/restore. Question detail renders linked images.
- Concept notes can store Google Sites URLs and accompanying files. The concept note row has Edit note for changing title, URL, description, and source tool; existing attachments are retained.
- Add/Edit PYQ only exposes title, question text, subject, topic, type, difficulty, answer link, screenshot. Hidden legacy question fields remain in the form payload to preserve existing record compatibility. The visual hiding bug was fixed with `.form-group[hidden]{display:none!important}`.
- IndexedDB moved to schema version 2, adding the questionId asset index with an upgrade path.
- Syntax checked recently: `app.js`, `db.js`, `sw.js`.

## Runtime and local browser notes

- Run from the project directory with `python -m http.server 5173` and use `http://127.0.0.1:5173/` or `http://localhost:5173/`.
- Leave the existing server window running while using the app. Several servers were accidentally started during earlier connection troubleshooting; avoid starting another when one is already listening.
- Service worker caching has repeatedly shown the old UI after files changed. Refresh the browser (Ctrl+Shift+R); sometimes one ordinary reload is needed for the service worker update to take effect. Cache version is bumped in `sw.js` for shell changes.
- The user's Chrome window showed the stale PYQ modal. After refresh, the updated modal was verified to show optional answer link and screenshot controls and only the intended metadata fields.

## User trial period and review

The user wants to use this version for a couple of sessions/days, then decide what to change. Do not expand the product spec just to keep coding. Help them gather concrete friction from actual study use:

- What did they want to add, and how quickly could they do it?
- Was screenshot paste/upload intuitive, and did it persist and reopen correctly?
- Did they find their screenshot question and its Google Sites answer easily?
- Did repeated attempts and revision feel natural for remembering and understanding?
- Did subject/topic choices match the way they organize GATE CSE study?
- What fields or clicks still felt unnecessary, confusing, or missing?
- Any browser, mobile, offline, or backup behavior that surprised them?

At the review, sort feedback by study impact and frequency. Make a small next iteration after looking at real use, and update this handoff plus authoritative docs. Preserve existing user data and migration compatibility.

## Original scope to keep in view

The supplied starting brief asked for question CRUD, taxonomy, search and filters, a solving workspace with hidden answer, append-only attempts, correctness/time/reasoning/mistake categories, manual Weak/Partial/Strong understanding, deterministic configurable revision, due/overdue/upcoming/weak/recently reviewed views, concept-linked multi-file visual notes, PDF/Markdown/image viewing, preservation of editable source files, reusable visual-note prompts, responsive desktop/Android use, local persistence, backup/restore, and offline operation.

The broader future roadmap includes concept relationships, note revisions, pattern/weakness analysis, study sessions, mock tests, explain-back/active recall, and only much later optional AI. Screenshot OCR, semantic search, generated explanations, cloud sync, auth, mock-test engine, and native visual-note authoring were explicitly outside the first release. Treat roadmap items as future ideas, not commitments; wait for the user's trial feedback.

## Next checks when the user returns

1. Ask what they noticed during actual use and collect examples before proposing broad changes.
2. Verify screenshot paste/upload → save → reload → open question → image view and backup/restore with an actual disposable sample, if the user is comfortable using sample content.
3. Verify Google Sites link save/edit/open in a new tab and concept note edit/cancel/close behavior.
4. Exercise question add/edit, subject/topic selection, attempts, revision scheduling, concept association, and modal cancel/close.
5. Check phone-sized layout and offline shell after first load.
6. Update `docs/IMPLEMENTATION_PLAN.md`, `docs/KNOWN_ISSUES.md`, `docs/CHANGELOG.md`, and affected design/data docs as checks reveal facts.

Do not claim the full end-to-end journey is verified yet. Attachment persistence, offline behavior, mobile responsiveness, and backup/restore round trip still need deliberate checks.
