# Decisions

One line on what, one on why. Newest last.

1. **Keep React, TypeScript and Vite.** The first app already used them, and a rewrite would cost study days.
2. **One log that is only added to.** If answers can't be changed, history and progress can't disagree. Everything else is worked out from the log.
3. **The log has its own database, `gate-os-study-db`.** The first app's database stays exactly as it is, so going back to the old version is always possible.
4. **An answer is saved when you say how sure you are, before the solution opens.** Closing the page afterwards can't lose it. Its id comes from the visit, so a double click can't save it twice.
5. **Opening a past question is also logged.** A question can be unseen only once, and later proof needs unseen questions.
6. **"I can't explain this yet" stays a gap for that visit,** even if you understand it after reading. Reading is not evidence.
7. **Restoring a backup only adds.** For a record in both places, the newer one stays. So a wrong file can't wipe anything.
8. **The place in a session is only a bookmark,** kept in localStorage. Losing it loses no answer.
9. **Topics are files, not code.** They can arrive and change without a change to the app.
10. **Moving pictures are drawn from facts,** worked out by `src/domain/schedules.ts` or by the script that made the topic. A test compares the two.
11. **The Figtree font is a file in the app** (free licence, 19 KB). No page depends on a font server, and it works offline. No new library was added.
12. **Aptitude is a section of its own, with the last 12 years only** (Sandeep, 26 December 2026). It is never mixed into the 12 subjects, the paper view or readiness, so it can't hide a gap there.
13. **2025 Set 1, 2025 Set 2 and 2026 Set 2 stay unopened on the Coverage page.** They are for full mocks from 24 January.
14. **A highlight is saved as the paragraph's text and a place in it,** not as a place on the page. So it shows in the session and in the full note, and is found again by its words after a note is edited. If the words are gone, it stays in the list with the old text.
15. **The browser paints the highlights** (CSS Custom Highlight API). The app adds nothing to the page that React made, so the two can't get in each other's way.
16. **The first screen is a real GATE paper** (chosen by Sandeep, 26 December 2026). It has no day-by-day route, so a missed day breaks nothing.
17. **A question on it is covered only if its topic's sessions are finished and that very question is in them.** A topic that still needs a second session can't look complete. Ticking a topic is a preview and is never saved.
18. **Sounds are made in the browser,** in `src/fun/sounds.ts`, from noise and short tones. No sound files and no library, and they work offline. A miss gets a soft thud, not a buzzer. Sounds and fairy lights each have a switch in the header.
19. **Every topic name has one text size.** A plain bar shows its marks, with no track behind it, because a track looks like progress. Colour alone shows progress.
20. **Phone and laptop sync through a private GitHub repository,** not a database. There is no new account, no library and no cost, and GitHub keeps every earlier version. One file per day, and both devices only add to it, so neither can overwrite the other. A free Supabase database was the other choice, but it pauses after a quiet week and needs a new account and access rules. Sign-in for a second person is a later decision.
21. **The sync key can open only that one repository,** and it expires after 90 days. It stays in the browser, never in a backup file or in this code. The app refuses to sync to a public repository.
22. **Questions that the 2027 syllabus dropped are never a gap.** Magnetic disk left Computer Organization, and ARP, ICMP, DHCP, SMTP, FTP, UDP and e-mail left Networks. `tools/syllabus.py` names the 8 questions since 2016 that fall outside and says why. They stay in the list in grey, and the paper on the first screen leaves them out.
23. **Sandeep's own pictures stay until the exam.** (26 December 2026.) A version with only drawings by Claude was made, tried and put in the archive the same evening: Sandeep studies best from their own notes. It comes back after the exam, for other learners. A picture of a teacher's slide still goes in only as a cleaned-up copy, because this repository is public.
24. **The tanpura is worked out in the browser** too, in `src/fun/tanpura.ts`: Pa, Sa, Sa and low Sa in C, with the natural fifth. It is soft, always off when the app opens, and has its own button.
25. **Sandeep's originals stay off the website.** (Sandeep, 26 December 2026.) The website has clean copies of a teacher's slides. Each device can show the originals from one file, and sync carries them through the private repository. They have a database of their own, away from the answers.
26. **A box on the first screen opens its question.** (Sandeep, 26 December 2026.) It opens alone and leaves your place in the session where it was. It is logged as opened, and one right answer never makes a topic covered.
27. **Every open paper from 2016 to 2026 is in the app, with official answers.** (Sandeep, 26 December 2026.) `tools/cut_questions.py` cuts one picture for each question out of the GATE Overflow PDFs. A question that a topic solves in full opens there instead. To improve one, replace its picture or put it in a topic.
28. **2025 Set 1, 2025 Set 2 and 2026 Set 2 stay closed until the mocks** (Sandeep, 26 December 2026), and their other questions are not in this repository.
29. **The live app shows only what helps to study.** (Sandeep, 26 December 2026.) No news page, no "What Claude changed", no counts of missing solutions. The Coverage page became the Syllabus page: every topic, its past questions and your own results. What was checked, corrected or still to be made is reported in the project, and `tools/check_topics.py` stops a topic whose text talks about how it was made.
30. **Long pages have headers that open and close, as in RemNote** (Sandeep, 26 December 2026). They are plain `details` elements, so the keyboard and the browser's own search work. What you leave open or closed is remembered in localStorage. In a note, a closed idea shows only its question, so closing all of them is a quick test.
31. **A question has one of four statuses: not done, solved, not sure, mistake** (Sandeep, 27 December 2026). You can change it on the paper and in the syllabus. The change is a new log entry of its own kind, so your answers stay as they were, and a later answer overrules it. "Solved" on the roadmap is now about the question and no longer about finished sessions.
32. **Concept Notes** holds the traversal through questions (Sandeep's name for the method; the code still says session), My gaps and Highlights. The old addresses still work.
33. **Your own solution pictures never go to the public website.** They are kept in the browser's picture database, one record per question. They go along with the sync, where two devices are merged, and into the backup file.
34. **A paper question without a topic can have a full solution**: `public/solutions/<number>.json`, in the format of a past question step, listed in `index.json`.
35. **The syllabus is the home of a question** (Sandeep, 27 December 2026). A question opened from it leads back to the same line, filter and place. Extra practice has a status too, and a mistake there is listed in My gaps. Each topic under "Start here" links to its full note and to its questions in the syllabus.
36. **The notes mix Sandeep's screenshots and our drawings** (Sandeep, 27 December 2026). A screenshot is used where the handwriting, arrows or working explain more; a drawing where the screenshot is a plain table or text, or hard to read. The picture file holds only the chosen screenshots, so every other place shows the drawing. Without the file, the website shows drawings everywhere.
37. **The icon is an AND gate with a tick**, for GATE and for a solved question. `public/icons/icon.svg` is the source, and the PNG files are made from it for older browsers and for a phone's home screen.
