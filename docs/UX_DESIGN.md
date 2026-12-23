# UX design

## Navigation and screens

Dashboard answers “what next?”; PYQ Library supports quick question capture from pasted or selected screenshots, search/filter/solve, and an optional external one-page answer link; Subjects & Topics organises taxonomy; Concepts & Notes connects assets and questions, with editable note details and links; Revision presents due work; Settings provides intervals, prompt, and backup/restore.

## Visual system

Phase 1 adopts a calm engineer's notebook: pale green paper with a dotted grid, ink outlines, yellow active navigation/highlights, teal utility accents, vermilion reserved for alerts, sketch-like uneven corners, and a restrained offset shadow on primary actions. Shared `.box`, `.btn`, `.note`, `.highlight`, and `.progress` classes define reusable primitives. Desktop uses a left rail; phones use bottom tabs. Current navigation labels map Home, Questions, Syllabus, Notes, and Revise to the existing working views; Mock test and Mistakes remain out of navigation until implemented. Use local/system font fallbacks only: no requested bundled Bricolage Grotesque, Figtree, or Kalam files are present yet, and remote fonts are prohibited by the local-first architecture.

## Interaction and accessibility

Short transitions and small press feedback; honor `prefers-reduced-motion`. Use semantic buttons/labels, keyboard focus, clear status text, and confirmation before destructive replacement. No sound by default. Keep dialogs dismissible and forms compact.
