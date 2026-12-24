# GATE OS

GATE OS is a local-first, offline-capable study workspace for one learner preparing for **GATE CSE**.

## Stack

- **React 19 + TypeScript + Vite**
- **IndexedDB** (`gate-os-react-db`) for structured records and screenshot `Blob` attachments
- **Vitest + `fake-indexeddb`** for focused unit and persistence tests
- Zero backend, account, cloud sync, AI, analytics, or remote font dependencies

## Local development

```bash
npm install
npm run dev      # http://127.0.0.1:5173
```

## Checks

```bash
npm run typecheck
npm test
npm run build
```

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Data model](docs/DATA_MODEL.md)
- [Implementation plan](docs/IMPLEMENTATION_PLAN.md)
- [Changelog](docs/CHANGELOG.md)
- [Known issues](docs/KNOWN_ISSUES.md)
- [Official GATE CSE 2027 syllabus](docs/GATE_CSE_2027_SYLLABUS.md)
