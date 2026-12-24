# Known issues

- Browser storage is scoped to the browser profile and may be cleared; export backups regularly.
- PDF display depends on browser support; Excalidraw is preserved as an original file rather than edited in-app.
- Large attachments can exceed browser storage limits or make JSON exports large.
- Offline install, attachment viewers, archive round trip, and full browser interaction flow still need live end-to-end checks. The in-app browser could not connect to the local server during implementation.
- The visual note viewer currently opens the first asset in a package; selecting a secondary asset needs a targeted runtime check and follow-up.

- The 320px layout is covered by responsive CSS but was not checked using an emulated narrow viewport in this browser session.
- Full app checks ran in the in-app browser profile; it does not expose the user's Chrome IndexedDB records. The GATE OS database name and schema upgrade path remain in place.


## Resolved

- A legacy second paste listener duplicated pasted screenshots in question forms. Removed; the remaining handler appends clipboard images once.

- Question deletion is destructive for that question’s linked screenshot and study history; the confirmation lists related record counts before deletion.
