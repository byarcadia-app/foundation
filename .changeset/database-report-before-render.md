---
"@byarcadia-app/database": patch
---

`MigrationGate` calls `onError` with `"migrate"` before it renders what follows the migrations: the
app's error screen after a failed migration, or the children after the foreign key check finds a
broken key. The app's report goes out, and its splash screen hides, before any of its screens mount.
A gate that unmounts while its migrations run still reports how they ended.
