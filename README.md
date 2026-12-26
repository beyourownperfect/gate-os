# GateOS

A study app for one person and one exam: GATE Computer Science, February 2027.
You explain an idea out loud, compare it with your note, solve the past questions that use it, and see what is still open.

## How it works

1. **A topic is a file.** Each session is one `topic.json`, drawings included, in `public/topics/<name>/`. The app only plays it.
2. **Every answer goes into one log.** Entries are only ever added. Gaps, progress and "seen before" are worked out from the log, never stored.
3. **Rules are kept away from screens.** `src/domain/` has no screen code, so each rule can be read and tested on its own.
4. **There is no server and no AI in the app.** Everything is kept in the browser, and one backup file holds it all. If you connect it, the log also syncs between your devices through a private repository in your own GitHub.

## Where things are

| Folder | What is in it |
| --- | --- |
| `src/domain/` | The rules: the log, gaps, coverage, roadmap, schedules |
| `src/data/` | Saving, backup, loading topics |
| `src/views/` | The screens. `session/` is the study session |
| `src/components/pictures/` | The moving pictures |
| `src/old/` | The first GateOS app, kept so its records still open (`?old`) |
| `tools/` | Python scripts that add and check topics |
| `docs/DECISIONS.md` | Why things are the way they are |

## Run it

```bash
npm install
npm run dev                      # http://127.0.0.1:5173
npm run typecheck && npm test    # the rules, the log and the backup
python3 tools/check_topics.py    # every topic: answers, order, pictures, nothing missing
```

## Add or correct a topic

```bash
python3 tools/add_topic.py <folder with topic.json and img> --lines "Linked lists" --change "What is new, in one line"
```

It stops if a question is missing, an answer differs from the key, an idea comes after the question that needs it, or a step that may have saved answers has disappeared.

## Publishing

`.github/workflows/deploy.yml` publishes every push to `main`, `master` or `refactor/react-ts`. Work happens on another branch and is tried out before it goes there.
