---
"@byarcadia-app/database": minor
---

An app keeps the last rows of a database whose file is gone or empty. SQLite takes such a file for a new database and deletes the WAL beside it, with the rows in it and without an error. Pass `createDatabase` the size of its files, and it looks before it opens anything. Such a WAL is then a file that does not open: nothing touches it, and `MigrationGate` reports it with `"open"` and draws `renderError`. An app that passes no `fileSize` runs as before. Nothing breaks.

```ts
import { File, Paths } from "expo-file-system";

export const db = createDatabase(() => openDatabaseSync("my-app.db"), schema, {
  fileSize: (suffix) => new File(Paths.document, "SQLite", `my-app.db${suffix}`).size,
});
```

When nothing was opened, `getFirstSync` of `db.$client` answers `null`. It was missing there, so a unit that read the connection once as it loaded stopped the app before the error screen.
