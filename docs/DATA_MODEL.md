# Data model

All current entities use UUID `id`, `createdAt`, and `updatedAt` unless stated otherwise. Implemented fields may expand compatibly.

## Implemented

- Subject: `name`, `color`, `order`.
- Topic: `subjectId`, `name`, `order`.
- Concept: `subjectId`, `topicId`, optional `subtopic`, `name`, `description`, `understanding`, `personalNotes`, `lastReviewedAt`.
- Question: `title`, `statement`, optional `answerUrl`, `subjectId`, `topicId`, optional `conceptIds[]`, `year`, `number`, `type` (MCQ/MSQ/NAT), `difficulty`, `options[]`, `correctAnswer`, `explanation`, `source`, `personalNotes`, `understanding`, `nextReviewAt`, `lastAttemptAt`, `revisitCount`. The answer URL is an optional HTTP(S) link opened externally.
- Attempt: `questionId`, `answer`, `correct`, `seconds`, `reasoning`, `mistakeCategory`, `createdAt`.
- VisualNote: `conceptId`, `title`, `description`, `sourceTool`, `createdAt`, `updatedAt`.
- Note: `conceptId`, `title`, optional `url`, `sourceTool`, `description`. Google Sites and other external references are stored as HTTP(S) URLs; the app does not embed or fetch the page.
- Asset: optional `noteId` or `questionId`, plus `name`, `mimeType`, `size`, and `blob`. Indexed by note and question ID; screenshot bytes remain unchanged and are included in backups.
- Review event: `questionId`, `completedAt`, optional `scheduledFor`.
- Settings: revision interval configuration, prompt text, theme, sound preference.

## Planned, not implemented

Concept dependency/relationship graph, modular note revisions, mock tests and answers, sessions, sync outbox/conflict records, and richer review analytics. Future schema should retain stable IDs, use foreign keys in app validation, index question subject/topic/concept/year/due and attempt question/date, and define deletion propagation.

## Validation

Require non-empty subject/topic/question title/statement and valid enum values. Optional year/number/solution/source remain optional. Imported JSON must be versioned and validated before replacing data.
