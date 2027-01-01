# Database

The app opens its database in `src/db/client.ts`, and `src/db/database-gate.tsx` runs `MigrationGate` over an empty journal: the app has no table. Read this before the first table, a schema change or a query.

## The first table

The `byarcadia-app-database` skill holds each file, `references/migrations.md` of it above all. `babel.config.js` turns a `.sql` import into text already. The rest comes with the first table, in one change:

1. Write the schema under `src/db/schema/` and pass it to `createDatabase` in `src/db/client.ts`, with `fileSize` over `expo-file-system`, as `references/migration-gate.md` of the skill shows.
2. `pnpm add -D -E drizzle-kit`, add `drizzle.config.ts`, and add the scripts `db:generate` (`drizzle-kit generate`) and `db:check` (`drizzle-kit check`).
3. In `metro.config.js`, wrap the Sentry config in `withMigrations`, inside `withUniwindConfig`.
4. Run `pnpm db:generate`. In `src/db/database-gate.tsx`, import the default of `./migrations/migrations` in place of the empty journal.
5. Add `pnpm exec drizzle-kit check` to `gate.steps` in `.ai/agentic.config.json`, before the type check.

It is done when `pnpm check` is green and the app opens on a simulator with the table.

A migration that has run on a device is never edited: a change is a new migration.

## Helpers over reads and writes

Three helpers are in the Starter, and no screen uses them yet. Each is a small file an app owns and changes, not a Package.

| helper                    | file                                     | does                                                                                           |
| ------------------------- | ---------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `useWrite(write, keys)`   | `src/db/hooks/use-write.ts`, from `@/db` | runs a write, then makes every read under `keys` again; `isPending` ends with the write        |
| `useReportedError(e, op)` | `src/infra/error-reporting/`             | reports the error of a failed read once for each new one, under an operation of the app's list |
| `readsAsOne(reads)`       | `src/infra/query-client/`                | several reads as one: failed once one has, and `refetch` reads only the failed ones again      |

The `byarcadia-app-database`, `byarcadia-app-error-reporting` and `byarcadia-app-ui` skills show each in use. A read's operation joins the `Operation` union first, such as `"remarks.read"`.
