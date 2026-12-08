---
"@byarcadia-app/database": patch
---

The README and the agent skill show their examples in the Layers of a Consumer App's `src/` (ADR 0012): the error screen and the Drizzle Studio bridge live in `src/db/`, the `QueryClient` in `src/infra/query-client/index.ts`, and the full wipe in the settings module; the migration gate wraps the app's `QueryProvider`. The skill keeps the layout an app already has and never moves its files. No API changes.
