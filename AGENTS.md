# Instructions for agents

Read `README.md` and `docs/DECISIONS.md` first. `docs/old/` describes the first app and is history.

- Never push to `main`, `master` or `refactor/react-ts` without Sandeep's yes: that publishes the live app.
- Never delete or rewrite saved study data. The log is only added to. Do not touch the databases `gate-os-db` and `gate-os-react-db`, except through `src/old/`.
- A step's id is permanent. Answers are saved under it.
- Coverage numbers come from `tools/coverage.py`, never typed by hand.
- Do not add a library without telling Sandeep why. Keep files small and names plain: Sandeep must be able to explain this code.
- The repository is public. Keep out the GATE Overflow PDFs, raw note screenshots and photos of a teacher's board.
