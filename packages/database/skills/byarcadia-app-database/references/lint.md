# Lint

Part of the `byarcadia-app-database` skill. Read it to turn on the database's lint rules.

## Lint

[`@byarcadia-app/anti-slop`](https://github.com/byarcadia-app/foundation/tree/main/tools/anti-slop#readme)
0.6.0 or later holds two rules for the database, and oxlint's own `no-restricted-imports` holds the
third. The app installs anti-slop as that README's Setup says, and turns the three on:

```json
{
  "jsPlugins": ["@byarcadia-app/anti-slop"],
  "rules": {
    "anti-slop/no-database-open-outside-client": ["error", { "owner": "src/db/client.ts" }],
    "anti-slop/no-async-transaction-callback": "error",
    "no-restricted-imports": [
      "error",
      {
        "patterns": [
          {
            "group": ["drizzle-orm/expo-sqlite", "drizzle-orm/expo-sqlite/*"],
            "importNames": ["useLiveQuery"],
            "message": "Read through TanStack Query, not drizzle's `useLiveQuery`: a second reactive layer keeps a second cache."
          }
        ]
      }
    ]
  }
}
```

- `no-database-open-outside-client` reports expo-sqlite's `openDatabaseSync`, `openDatabaseAsync`
  and `SQLiteProvider` in any file but `owner`, the app's client. `owner` is a path from the app's
  root, `src/db/client.ts` by default, so the app lints from its root. A second connection has
  none of the pragmas `createDatabase` turned on.
- `no-async-transaction-callback` reports an `async` callback passed to a `transaction()` method
  (see [Query functions](queries.md#query-functions)).
- `no-restricted-imports` with `importNames` reports Drizzle's `useLiveQuery`, and refuses a
  namespace import of the driver whole. The app reads through TanStack Query. The native rule does
  not see `require` or `await import()`.
