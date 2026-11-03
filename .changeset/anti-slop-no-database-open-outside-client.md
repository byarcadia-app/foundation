---
"@byarcadia-app/anti-slop": minor
---

A new rule, `no-database-open-outside-client`, keeps an app to one connection per database file. It
reports expo-sqlite's `openDatabaseSync` in any file but the one that owns the connection. It sees
an import by name, a namespace import, `require`, `import()` and a re-export. Its one option,
`owner`, is that file's path from the app's root, `src/db/client.ts` by default, and the message
names it:

```json
{ "anti-slop/no-database-open-outside-client": ["error", { "owner": "app/db.ts" }] }
```
