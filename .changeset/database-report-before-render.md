---
"@byarcadia-app/database": patch
---

`MigrationGate` calls `onError` with `"migrate"` in the commit that mounts the app's error screen
after a failed migration, or its children after the foreign key check finds a broken key, before any
effect of theirs runs. The report goes out before the app's screens act on their mount, and before
the error screen shows.
