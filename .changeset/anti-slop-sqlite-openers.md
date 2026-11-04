---
"@byarcadia-app/anti-slop": minor
---

`no-database-open-outside-client` reports `openDatabaseAsync` and `SQLiteProvider` as it reports
`openDatabaseSync`, in any file but the one `owner` names. `SQLiteProvider` opens its database
through `openDatabaseAsync`. In an app that turns the rule on, a file that imports either outside
the owner fails lint. `deserializeDatabaseSync` and `deserializeDatabaseAsync` pass: they open an
in-memory database.

The message says what a second open does. expo-sqlite gives it the connection it already holds
while the database path and options match. With other options or `useNewConnection`, it opens a
second connection, without the owner's per-connection pragmas, foreign keys among them.
