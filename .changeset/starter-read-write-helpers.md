---
"@byarcadia-app/database": patch
"@byarcadia-app/error-reporting": patch
"@byarcadia-app/ui": patch
---

The samples of the Package skills use the small helpers the Starter now holds over an app's reads and writes: `useWrite` in `src/db/hooks/`, `useReportedError` in `src/infra/error-reporting/` and `readsAsOne` in `src/infra/query-client/`. Each sample also says how an app without them writes its own.

Nothing breaks, and an app changes nothing.
