# Data model

All entities use UUID `id`, `createdAt`, and `updatedAt` ISO strings. The React + TypeScript app stores records in IndexedDB database **`gate-os-react-db` (v1)**.

## Object stores

- **`subjects`**: `name`, `color`, `order`. Seeded with the default GATE CSE subject list on first launch.
- **`topics`**: `subjectId`, `name`, `order`. Deleting a topic detaches linked questions, concepts, notes, note revisions, and recall cards (`topicId = null`) in one transaction.
- **`concepts`**: `subjectId`, `topicId | null`, optional `subtopic`, `name`, `description`, `understanding`, `personalNotes`, `lastReviewedAt`.
- **`questions`**: `subjectId`, `topicId | null`, `type` (`MCQ` | `MSQ` | `NAT`), optional `title`, `statement`, `year`, `number`, `difficulty`, `options[]`, `correctAnswer`, `explanation`, `answerUrl` (validated HTTP/HTTPS), `stage` (0–4), `nextReviewAt`, `lastAttemptAt`, `revisitCount`.
- **`attempts`**: Append-only. `questionId`, `answer`, `correct`, `confidence` (`Guess` | `Shaky` | `Solid`), `selfMarked`, `seconds`, optional `reasoning`, `mistakeCategory`.
- **`notes`**: `conceptId`, optional `topicId`, `title`, optional `url` (validated HTTP/HTTPS Google Sites link), optional `sourceTool`, `description`.
- **`noteRevisions`**: Distinct from question `attempts`. `noteId`, `conceptId`, `topicId | null`, `outcome` (`incomplete` | `complete`), `reviewedAt`, optional `sessionId`.
- **`assets`**: Optional `questionId` or `noteId`, `name`, `mimeType`, `size`, `blob` (`Blob`). Included as base64 data URLs in JSON backups.
- **`events`**: `type` (`question` | `card` | `note`), optional `questionId`/`cardId`/`noteId`, `completedAt`, optional `correct`, `confidence`, `seconds`, `scheduledFor`, `sessionId`.
- **`cards`**: Recall cards created only when the learner writes something in *“Next time I will…”*. `front`, `back`, `topicId | null`, optional `questionId`/`mistakeId`, `stage`, `dueAt`, optional `lastReviewedAt`.
- **`mistakes`**: `questionId`, `category`, optional `nextTime`, `missedAt`, `dueAt`, `correctRetryDays[]`, `clearedAt | null`, optional `sureWrong`, `cardId`. Cleared after 2 correct retries on different days.
- **`settings`**: Singleton `id: 'main'`, `examDate` (default `2027-02-06`), `sessionMinutes` (`15` | `25` | `50`, default `25`), optional `lastSubjectId`, `lastTopicId`, `lastType`.

## Question scheduling rule (deterministic)

- Wrong or `Guess` → **1 day** (`stage 0`)
- `Shaky` → **3 days** (`stage 1`)
- `Solid` → **7 days** (`stage 2`), then **21 days** (`stage 3`), then **45 days** (`stage 4`) for repeated Solid reviews.
- Capped at `examDate - 1` (never before today).

## Backups

JSON format `gate-os-backup` (version 2; accepts version 1 imports compatibly). All sections and asset data URLs are validated before clearing or replacing local records.
