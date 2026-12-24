# Data model

All current entities use UUID `id`, `createdAt`, and `updatedAt` unless stated otherwise. Implemented fields may expand compatibly.

## Implemented

- Subject: `name`, `color`, `order`.
- Topic: `subjectId`, `name`, `order`.
- Concept: `subjectId`, `topicId`, optional `subtopic`, `name`, `description`, `understanding`, `personalNotes`, `lastReviewedAt`.
- Question: `title`, `statement`, optional `answerUrl`, `subjectId`, `topicId`, optional `conceptIds[]`, `year`, `number`, `type` (MCQ/MSQ/NAT), `difficulty`, `options[]`, `correctAnswer`, `explanation`, `source`, `personalNotes`, `understanding`, `nextReviewAt`, `lastAttemptAt`, `revisitCount`. The answer URL is an optional HTTP(S) link opened externally.
- Attempt: `questionId`, `answer`, `correct`, `confidence` (`Sure` / `Unsure` / `Guess`), `selfMarked`, `seconds`, `reasoning`, `mistakeCategory`, `createdAt`. Attempts remain append-only.
- VisualNote: `conceptId`, `title`, `description`, `sourceTool`, `createdAt`, `updatedAt`.
- Note: `conceptId`, `title`, optional `url`, `sourceTool`, `description`. Google Sites and other external references are stored as HTTP(S) URLs; the app does not embed or fetch the page.
- Asset: optional `noteId` or `questionId`, plus `name`, `mimeType`, `size`, and `blob`. Indexed by note and question ID; screenshot bytes remain unchanged and are included in backups.
- Review event: question `questionId` or card `cardId`, `completedAt`, `correct`, optional `confidence`, `seconds`, and `scheduledFor`.
- Settings: exam date (default `2027-02-06`), legacy interval configuration and prompt text, theme, sound preference.
- Recall card: `front`, `back`, optional `topicId`, optional `questionId` and `mistakeId`, `stage` (0–3), `dueAt`, optional `lastReviewedAt`.
- Mistake: `questionId`, `category`, `nextTime`, `missedAt`, `dueAt`, `correctRetryDays[]`, optional `clearedAt`, `sureWrong`, optional `cardId`.

## Planned, not implemented

Topic recall rounds, automatic topic progress, mock tests and answers, sync outbox/conflict records, and richer review analytics. Question deletion is confirmed and transactionally removes its linked assets, attempts, review events, recall cards, and mistakes. Topic deletion detaches linked questions, concepts, and cards while preserving those records. Future schema should retain stable IDs and use foreign keys in app validation.

## Validation

Require non-empty subject/topic/question title/statement and valid enum values. Optional year/number/solution/source remain optional. Imported JSON must be versioned and validated before replacing data.
