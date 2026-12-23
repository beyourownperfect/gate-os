# Product requirements

## Product

A personal, local-first GATE CSE learning and revision system. The first release connects a manually curated PYQ library to concept workspaces containing visual note packages.

## MVP scope

- Editable subject/topic/subtopic taxonomy and concept records.
- PYQ CRUD with year, number, type, difficulty, statement, options, answer, explanation, source, personal notes, concept links, and understanding state.
- Search, filters, sorting, solving workspace, hidden solution, append-only attempts, mistake categories, time, reasoning, and manual understanding updates.
- Deterministic revision queue with configurable intervals, manual due date, completion history, weak/due/overdue views.
- Concept workspaces with linked PYQs, personal notes, status, and grouped visual note assets. Import PDF, Markdown, image, SVG, and Excalidraw source files; preserve originals.
- Editable reusable external visual-note prompt.
- Dashboard, local persistence, JSON backup/restore, and offline app shell.

## Core journey

1. Organise a subject and its topics.
2. Add a PYQ and optionally place it under a concept.
3. Solve it, reveal solution, record correctness/time/mistake/reasoning, and set understanding.
4. Revisit from due/overdue queue; append a new attempt.
5. Open the concept to see its visual notes and linked PYQs together.
6. Import a multi-file note package, view a supported asset, and retain editable source.
7. Export a backup and restore it when needed.

## Exclusions

No AI calls, cloud sync, authentication, mock-test engine, generated explanations, screenshot OCR, semantic search, or native visual-note authoring in v1.

## Acceptance criteria

Core question, attempt, concept, note-import/view, association, persistence, backup/restore, and offline journeys are usable without an external service. Where a viewer cannot render a format safely, provide its original download.
