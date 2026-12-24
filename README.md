# GATE OS

GATE OS is a local-first study workspace for GATE CSE. The first release focuses on a PYQ revision tracker and concept-linked visual notes.

## Current version

Local-first study app with the Phase 1 daily session and question capture workflows. See the [project guide](docs/PROJECT_GUIDE.md) for implemented workflows and limitations.

## Stack

Dependency-free HTML, CSS, and JavaScript. Data persists in the browser using IndexedDB; no account, backend, AI service, or network connection is needed. A service worker supports offline use after the first load.

## Run

Serve this folder with any static file server (for example `python -m http.server 5173`) and open `http://localhost:5173`. Browser storage and service workers require localhost or HTTPS. No install step is needed.

## Use

Add subjects/topics, create PYQs, record attempts, and associate questions and visual note packages with concepts. Back up from Settings to export a JSON archive; restore it there. Attachments are included in the archive.

## PWA

On localhost/HTTPS, use the browser's Install option. The app shell is cached for offline use. Browser storage is local to that browser profile; export backups regularly.

## Documentation

- [Requirements](docs/PRODUCT_REQUIREMENTS.md) · [Architecture](docs/ARCHITECTURE.md) · [Data model](docs/DATA_MODEL.md) · [Project guide and recommendations](docs/PROJECT_GUIDE.md) · [Official GATE CSE 2027 syllabus](docs/GATE_CSE_2027_SYLLABUS.md)
- [UX](docs/UX_DESIGN.md) · [Visual notes workflow](docs/VISUAL_NOTES_WORKFLOW.md) · [Implementation plan](docs/IMPLEMENTATION_PLAN.md)
- [Roadmap](docs/ROADMAP.md) · [AI roadmap](docs/AI_ROADMAP.md) · [Testing](docs/TESTING.md)
- [Security and data](docs/SECURITY_AND_DATA.md) · [Decisions](docs/DECISIONS.md) · [Changelog](docs/CHANGELOG.md) · [Known issues](docs/KNOWN_ISSUES.md)
