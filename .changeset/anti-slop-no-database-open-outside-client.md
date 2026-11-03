---
"@byarcadia-app/anti-slop": minor
---

A new rule, `no-database-open-outside-client`, reports expo-sqlite's `openDatabaseSync`, imported by
name, through a namespace, by `require`, by `import()` or by a re-export, in any file but the one
that owns the app's database connection, so the app never holds two connections to one database
file. Its one option, `owner`, is that file's path from the app's root, `src/db/client.ts` unless
the app sets another, and the message names it:

```json
{ "anti-slop/no-database-open-outside-client": ["error", { "owner": "src/db/client.ts" }] }
```
