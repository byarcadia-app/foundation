---
"@byarcadia-app/database": minor
---

**Breaking:** the `onError` of `MigrationGate` hears a third operation, `"open"`. An app that keeps `createDatabase(sqlite, schema)` never receives it and runs as before; one that types its operations adds the name:

```diff
- type Operation = "migrate" | "seed";
+ type Operation = "open" | "migrate" | "seed";
```

A database file that does not open shows the app's error screen in place of a crash at each start. Pass `createDatabase` the function that opens the connection. A file SQLite refuses to open, damaged or one the app may not read, then reaches `onError` with `"open"` and `renderError`, and the connection stays open, so SQLite changes neither the file nor its log. Hide the splash screen on `"open"` too, or it covers the error screen:

```diff
- export const sqlite = openDatabaseSync("my-app.db");
- export const db = createDatabase(sqlite, schema);
+ export const db = createDatabase(() => openDatabaseSync("my-app.db"), schema);
```

```diff
- if (operation === "migrate") {
+ if (operation !== "seed") {
    void SplashScreen.hideAsync();
  }
```

What takes the connection itself, such as Drizzle Studio's bridge, reads it from `db.$client`.
