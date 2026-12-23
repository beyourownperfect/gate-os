# Security and data

Records and attachments live in the browser profile. There is no account, telemetry, or external API. User text must be escaped in rendered HTML. File downloads retain original bytes; imports and archive restores need validation. JSON backups contain all local study data and should be kept private. Browser storage may be cleared or quota-limited; maintain backups.

Future cloud work requires explicit authentication, transport security, private object storage, access policies, retryable upload queue, deletion propagation, and conflict handling. No cloud sync is part of v1.
