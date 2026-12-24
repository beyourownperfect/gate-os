# Architecture

## Current implementation (React + TypeScript)

GATE OS v2 is a local-first React 19 + TypeScript + Vite web app with zero backend, account, cloud, AI, or remote font dependencies.

```
src/
  main.tsx                    # App bootstrap and CSS imports
  App.tsx                     # Root state, IndexedDB hydration, dialog/session orchestration
  types/models.ts             # Shared TypeScript domain interfaces & constants
  domain/
    subjects.ts               # Default GATE CSE subjects and short chip labels
    study.ts                  # Pure deterministic rules (dates, answer matching, 1/3/7/21/45 schedule, topic status, note revision stats, queue builder, URL safety)
  data/
    db.ts                     # IndexedDB repository (gate-os-react-db), transactional deletes
    backup.ts                 # Versioned JSON backup validation, export, restore (data URLs)
  hooks/
    useObjectUrl.ts           # Revocable object URL lifecycle for image Blobs
  styles/
    tokens.css                # Notebook palette, borders, radii, system fonts
    base.css                  # Shared primitives (.box, .btn, .chip, .progress, reduced motion)
    layout.css                # Sidebar / bottom nav, responsive down to 320px, fullscreen session
  components/
    ui/                       # Button, Chip, Dialog, Toast
    Layout.tsx                # Navigation shell (Today, Topics, Questions, Mistakes, Add, Settings)
    SubjectChipRow.tsx        # Horizontal scrollable row of short subject chips
    TopicFormDialog.tsx       # Topic create/edit with autofocus & subject chips
    NoteFormDialog.tsx        # Note create/edit with validated Google Sites URL
    QuestionFormDialog.tsx    # Screenshot-first add/edit (single paste listener, drag-drop, thumbnails)
  views/
    TodayView.tsx
    TopicsView.tsx
    TopicDetailView.tsx
    QuestionsView.tsx
    QuestionDetailView.tsx
    MistakesView.tsx
    SettingsView.tsx
    StudySessionOverlay.tsx
```

## Data flow

User action → React view/dialog → pure domain validation/scheduling (`src/domain/study.ts`) → IndexedDB repository (`src/data/db.ts`) → state refresh. Screenshot files are stored as `Blob` records in the `assets` object store and displayed with revocable object URLs.

## Database isolation

The React + TypeScript refactor uses `gate-os-react-db` (version 1) so the earlier Vanilla JS browser database (`gate-os-db` from commit `d6b59a8`) is never silently cleared or modified.
