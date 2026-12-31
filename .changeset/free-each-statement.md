---
"@byarcadia-app/database": patch
---

An app that writes often no longer grows in memory with each write. `createDatabase` returns a database that frees the statement of each query once it has run or thrown, the `begin`, `commit` and `rollback` of `db.transaction` among them. Drizzle's own session frees none until the connection closes. A statement made with `.prepare()` stays with its owner: make it once, not on each run.
