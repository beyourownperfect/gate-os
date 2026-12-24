# Changelog

## 2026-12-23

- Inspected clean, empty repository and recorded product/architecture documentation.
- Added local-first app foundation, PYQ and concept workflows, grouped visual note assets, backup/restore, and offline shell.
- Added deterministic review interval settings, due queue, responsive styles, and documented local verification blocker.
- Added optional Google Sites answer URLs to PYQs and concept notes, with safe new-tab links and editable concept note metadata.
- Simplified Add/Edit PYQ to title/text, screenshot, answer link, subject/topic/type/difficulty; added screenshot paste/upload persistence and question-linked image viewing.
- Rechecked the live Chrome PYQ modal and fixed hidden form groups being exposed by CSS display rules.
- Phase 1 redesign: added notebook tokens, dot-grid paper, hand-drawn outlines, reusable box/button/note/highlight/progress styles, and desktop/mobile navigation labels/layout. No screen or study-logic redesign is included in this phase.
- Added an agent-ready project guide describing implemented study workflows, implementation boundaries, known gaps, and a prioritized study-first improvement path.
- Added an official GATE 2027 CS syllabus transcription sourced from IIT Madras, and consolidated overlapping project handoff documentation into the project guide.
- Phase 1 daily study loop: added a 30/60/90-minute session queue, timed question solving, confidence-based 1/3/7/14-day scheduling, due recall cards, miss-to-mistake/card capture, mistake retry and filtering, exam countdown, and local-date handling. Added additive IndexedDB v3 stores with a full-backup prompt before upgrades and v2 archive compatibility.

- Phase 2 interaction redesign: Today, Topics, Questions and Mistakes navigation; screenshot-first Add; chip filters; topic detail notes; focused session feedback; and network-first service worker refresh.

- Fixed duplicated screenshot capture in Add/Edit question: removed the second document-level paste handler; question subject chips use the shared abbreviated labels.

- Added Delete question inside Edit question with a confirmation listing associated records; deletes the question, screenshots, attempts, events, cards, and mistakes atomically.
