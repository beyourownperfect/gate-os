# GATE OS — Project Guide and Product Recommendations

Purpose: give a future coding agent a reliable, code-grounded description of the working product, its reasons, its limits, and a low-risk way to make study more effective. Read this with `AGENTS.md`, `docs/SESSION_HANDOFF.md`, `docs/PRODUCT_REQUIREMENTS.md`, and `docs/DATA_MODEL.md` before making changes.

## Product in one paragraph

GATE OS is a personal GATE CSE study tracker and concept-linked notes library. It is intended to reduce the overhead of collecting questions, reviewing mistakes, organizing notes, and deciding what to study next. The core learning loop is: capture a PYQ/exercise and its source → attempt it → record the result and reflection → revisit it later → connect it to a concept and supporting note. The app is local-first and avoids accounts, cloud requirements, AI calls, and recurring service costs. The goal is better exam performance, not maximizing software features.

## Current architecture

- **Frontend:** single-page vanilla HTML, CSS, and JavaScript. `index.html` owns the app shell and modal roots; `app.js` renders all screens and handles interactions; `styles.css` is the shared stylesheet.
- **Persistence:** `db.js` wraps IndexedDB. Database name is `gate-os-db`, schema version is 2. Structured records and attachment blobs are stored locally in a browser profile.
- **Offline shell:** `sw.js` caches the static shell and files. Its cache name is versioned to invalidate stale app shells. Service-worker cache and IndexedDB content are separate concerns.
- **Development server reality:** the repository currently has no `package.json`, Vite config, or build step. It is served as static files with `python -m http.server 5173`. A user must consistently use the same browser profile and exact origin (`127.0.0.1` and `localhost` are separate storage origins). Do not describe the present project as Vite-based.
- **Data flow:** delegated browser event → basic input validation → `GateDB` operation → reload local stores → rerender view. Rendering is string-based with an `esc()` helper for user text.
- **Code organization:** `app.js` is currently a monolithic IIFE with state, rendering, forms, actions, and event listeners. This is fine for the small MVP but makes new workflows and regression checking harder as features grow.

## Implemented workflows and why

### 1. Home / dashboard

Shows question totals, due and overdue counts, weak-status count, recent attempts, and recently added notes. The intent is to give a quick orientation and point back into study activity. It currently does not run a mixed “today's session” queue; its primary CTA routes to the PYQ list or revision screen. Empty states are used when there is no content.

### 2. Question capture and library

- Questions can be created and edited. The current visible quick form has optional title and question text, subject, topic, type (MCQ/MSQ/NAT), difficulty, optional Google Sites answer link, and optional screenshot.
- A screenshot can be selected from files or pasted while the form is open. Images are saved as Blob assets with a `questionId`; question details render them. This is attachment storage, not OCR: the app does not read question text from an image.
- A valid `http:` or `https:` Google Sites answer link is stored on the question and opened in a new tab using `noopener noreferrer`. The app does not embed or fetch the page.
- At least one of title, question text, screenshot, or answer link is needed for a useful saved record. A fallback title is created when only screenshot/text/link content is supplied.
- Older question properties (year, question number, options, answer, source, explanation, notes, concept IDs, etc.) remain supported in the data model and are kept in the hidden form payload for compatibility, but they are currently hidden in the quick capture UI.
- The library supports search by title/question text; filters for subject, year, type, difficulty, and understanding state; and sorting by recent addition, last attempt, or due date. It does not currently expose every filter listed in the original brief (for example topic/subtopic filters).

**Why:** quick capture is more valuable than a demanding form when questions come from screenshots and the detailed solution is maintained in a Google Sites page. Optional fields let the user add metadata during later passes.

### 3. Solving and attempts

Question detail shows the stored question text/image, options when present, a reveal-answer/solution area, answer entry, time field, mistake-category selector, reasoning field, understanding controls, manual due-date field, and attempt history. “Record attempt” appends a new attempt record and updates the question's last-attempt timestamp, next-review date, and revisit count. Prior attempts are not overwritten.

Correctness currently uses a normalized, case-insensitive string comparison between the typed answer and `correctAnswer`. If no correct answer is stored, an attempt cannot be automatically marked correct. This is not yet the redesign's requested option-picker UI, MSQ checkbox logic, NAT normalization, auto timer, guessed/shaky/solid outcome prompt, keyboard shortcuts, or self-marked unknown-answer flow. Time is entered by the user rather than automatically timed.

**Why:** an append-only history can show whether the learner is improving and preserve the reasoning and mistake context that a single “right/wrong” flag loses. The present implementation is a first pass; it needs more reliable answer types and learner self-rating before the scheduler can be trusted as adaptive.

### 4. Understanding and revision

- Questions have manually controlled `weak`, `partial`, and `strong` states.
- Due status is derived from a stored `nextReviewAt` date. The revision page lists due and overdue questions, ordered by due timestamp, and shows weak/recently reviewed counts.
- Every recorded attempt schedules a new date. Intervals are configurable in Settings; the initial list is `[1, 3, 7, 14, 30]` days. The current deterministic heuristic uses correctness, attempt count, and the existing question understanding state to choose an interval. Manual scheduling is also available.
- There is no dedicated note-recall queue, mixed session runner, daily streak logic, “two correct retries on different days” mistake clearance, or full event analytics yet.

**Why:** retrieval attempts spaced over time are more useful for durable recall than relying on rereading alone. The current scheduler is simple and explainable, but it should not be mistaken for a proven personalized algorithm. Research supports spacing and retrieval practice broadly; it does not validate this app's particular interval formula.

### 5. Subjects, topics, and concepts

- A seeded set of GATE CSE subjects can be edited; users can add subjects and topics. Topic records belong to subjects.
- Concepts are separate records with subject/topic association, description, understanding state, and personal notes.
- Questions can be linked to concepts; concept workspaces show linked questions and note records. Users can create/edit concepts and associate existing questions.
- There is no full subtopic taxonomy editor, topic-level progress dashboard, prerequisite graph, mastery model, or syllabus milestone checklist yet.

**Why:** the taxonomy gives useful browse/filter structure while concept workspaces are intended to connect practice and explanatory material instead of scattering them across folders.

### 6. Notes and external study pages

- A concept note can store a title, Google Sites URL, source tool, description, and zero or more local assets.
- Users can edit a saved concept note's title, URL, source, and description without removing its existing files. Valid external links open in a new tab.
- Assets can be previewed when supported (PDF, image, Markdown/text); other formats are preserved and downloadable. Multi-file note packages keep PDFs together with source/editable files.
- A reusable external visual-note prompt is editable and copyable in Settings. It is not sent to an AI service by GATE OS.

**Why:** the app can act as a lightweight index and recall hub while the user's detailed visual explanation lives in Google Sites or another authoring tool. This avoids attempting to build a rich note editor inside the study tracker.

### 7. Local data, backup, and offline use

- Records live in IndexedDB for the current browser profile and origin. Closing the local server should not erase them; changing from `localhost` to `127.0.0.1`, changing browser profile, or clearing browser storage means looking at a different local data store.
- Settings can export a JSON archive containing all stores and blobs (blobs are serialized as data URLs) and restore an archive. Restore replaces records after a confirmation.
- The service worker caches the shell after localhost/HTTPS use. It is not a cross-device sync mechanism.

**Why:** browser storage allows offline use with no account or backend. Its tradeoff is origin/profile isolation and browser-managed quota/eviction. The browser Storage API supports measuring usage and requesting persistent storage; backups must remain the recovery mechanism regardless.

## Explicitly not implemented yet

Do not tell users or build code assuming these are working: a session orchestrator; one-question full-screen solving sheet; auto timer; tappable MCQ/MSQ/NAT answer controls; answer reveal followed by confidence choice; corrected 1/3/7/21/45 schedule; mistake retry screen and spaced clearance rule; robust syllabus progress and editable starter topic tree; topic filters; Google Sites answer reveal inside the new solving flow; mock tests/palette/scoring/autosave; streak/rest-day logic; sound and volume controls; mobile filter sheet; screenshot OCR; cloud sync; or native visual-notes authoring. They remain proposal/roadmap items.

## Why the current method can feel dated

The product works like a small set of CRUD screens: create a record, browse a list, open a detail dialog, fill an attempt form, then visit a separate revision list. The user still decides much of the study sequence and repeats metadata entry. The schedule sees a few fields rather than a coherent history of recall evidence. Separately, static screens and modal-based detail views can make a study session feel like managing a database instead of studying.

The answer is not automatically a bigger framework or AI. The main opportunity is to move the interaction model from “manage records” to “do one useful study session,” while retaining a small, transparent data model.

## Recommended more efficient direction

### Priority 1 — make the next study action obvious

Create a deterministic `Start session` queue from existing data: overdue question reviews first, then due items, then a small number of weak/never-attempted items. Let the learner pick a short time budget or stop at any time. Use one item at a time and keep the “why this is here” label visible. This reduces planning/administration without adding an external service or opaque recommendation engine.

### Priority 2 — make one capture form serve later enrichment

Use a single quick capture path: paste/drop screenshot, optionally paste answer URL, select subject/topic, save. Make `Save and add another` available. Store source/provenance and creation time automatically. Support editing metadata later. Avoid requiring exact transcription or full solution entry at capture time. If typed text is present, retain it as searchable supplemental text; do not require OCR in the MVP.

### Priority 3 — record evidence, not only a label

For each attempt store: answer representation, correctness (`correct` / `incorrect` / `self-marked` / `unknown`), confidence or recall rating, elapsed seconds, mistake category, optional reflection, timestamp, and source question ID. Keep attempts append-only. Derive current review state from those events (or update a materialized schedule inside the same transaction). Treat `weak/partial/strong` as a view of this evidence and keep manual override available.

For MCQ, persist option IDs and selected IDs, not option text typed into a free-text field. For MSQ, compare sets of selected IDs. For NAT, normalize only according to explicit question configuration (tolerance, exact integer, decimal, units). When an answer key is missing, let the learner self-mark and keep that outcome distinct from automatically scored correctness.

### Priority 4 — use a small explainable scheduler, then tune from real use

Start with the user's proposed intervals (1, 3, 7, 21, 45 days) and simple rules: wrong/guessed → 1; shaky → 3; solid → 7 then 21/45 after repeated successful recall. Store the chosen due date and the reason, not just an unexplained number. Keep manual reschedule. Do not build a complex SM-2/FSRS clone until the user has enough real history and can judge whether the simple schedule is causing too many or too few reviews. Scheduled intervals are a practical policy choice, not a scientifically guaranteed optimum for each user/question.

### Priority 5 — unify question, concept, and note recall without duplicating content

Keep a canonical `StudyItem`/question with a source screenshot and metadata; keep `Attempt` as an immutable event; keep `Concept` and `Note` as separate entities; connect through explicit links. A note can have a short recall prompt and a reveal action. A Google Sites link stays a reference, not embedded duplicate content. One session queue can mix due questions and due note prompts while each type keeps an appropriate response flow.

### Priority 6 — harden local reliability before sync

- Keep `127.0.0.1` vs `localhost` usage explicit in onboarding; show current storage origin in Settings.
- Add a visible last-backup date/reminder and safe export flow; test archive round trips.
- Call `navigator.storage.estimate()` to warn about storage use; consider `navigator.storage.persist()` with a user-understandable explanation and graceful fallback. Catch/report quota failures. MDN documents quota and eviction behavior; persistent storage is still not a backup.
- Validate imported backup version/shape before clearing current records, offer a backup-before-restore step, and report what was restored.
- Add proper indexes for questions by due date/subject/topic and attempts by question/date as volume grows. Keep migration functions additive and tested against a copy of an existing database.

### Priority 7 — reduce regression cost with a modest code boundary

Do not migrate to Vite solely for fashion. The current static setup is adequate for this dependency-free local app. First extract a small repository/service layer for question capture, attempt submission, scheduling, and backup; separate those deterministic functions from HTML rendering. Add a few focused tests for scheduler cases, answer normalization, migration, and archive validation before larger feature changes. If test tooling is introduced, choose the smallest dependency-free or already available option and document how to run it.

### Priority 8 — defer expensive breadth until learning value is proven

Do not build mock tests, analytics dashboards, audio, OCR, or cloud sync before the daily capture → solve → revisit loop is reliable and used. Mock test is a later, bounded feature. Cloud sync requires identity, conflict resolution, security, and maintenance. A static host alone does not sync IndexedDB data between browsers/devices.

## Recommended sequence

1. Observe actual use for several sessions: capture time, question flow, review friction, data reliability.
2. Finish Phase 2 screens/dialogs around current workflows; avoid changing the schema at the same time.
3. Implement and validate one study session with current questions and append-only attempts.
4. Redesign answer/result/self-rating and scheduler as a focused, backwards-compatible migration.
5. Add mistakes grouping/retry once attempt outcome categories are trustworthy.
6. Add mock tests only after answer configuration/scoring is well-defined.
7. Review cross-device hosting/sync only after backup and migration behavior is proven.

## References

- Retrieval practice review: [Using Testing as a Learning Tool](https://pmc.ncbi.nlm.nih.gov/articles/PMC6920642/).
- Spacing and retrieval review: [The science of effective learning with spacing and retrieval practice](https://www.nature.com/articles/s44159-022-00089-1).
- Spacing meta-analysis: [Cepeda et al., Distributed practice in verbal recall tasks](https://pubmed.ncbi.nlm.nih.gov/16719566/).
- Browser persistence and eviction: [MDN Storage quotas and eviction criteria](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria).
- IndexedDB data model and transactions: [MDN IndexedDB basic terminology](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API/Basic_Terminology).
