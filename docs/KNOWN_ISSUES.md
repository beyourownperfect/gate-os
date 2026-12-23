# Known issues

- Browser storage is scoped to the browser profile and may be cleared; export backups regularly.
- PDF display depends on browser support; Excalidraw is preserved as an original file rather than edited in-app.
- Large attachments can exceed browser storage limits or make JSON exports large.
- Offline install, attachment viewers, archive round trip, and full browser interaction flow still need live end-to-end checks. The in-app browser could not connect to the local server during implementation.
- The visual note viewer currently opens the first asset in a package; selecting a secondary asset needs a targeted runtime check and follow-up.
