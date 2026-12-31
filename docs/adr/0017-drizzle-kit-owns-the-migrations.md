---
status: accepted
---

# A Consumer App's database lives in `src/db`, and drizzle-kit owns its migrations

A Consumer App opens one SQLite connection in `src/db/client.ts`, in the function it passes to `createDatabase` of `@byarcadia-app/database`. The database layer is the `db` Layer of ADR 0012, `src/db/`, not a folder of `src/modules/`: the anti-slop rule `no-database-open-outside-client` takes `src/db/client.ts` as its owner path. A screen imports from `@/db` only.

`src/db/migrations/` is drizzle-kit's output: the `.sql` files, `meta/` and `migrations.js`. Lint and format ignore the folder, because `drizzle-kit generate` rewrites `migrations.js` in its own style and its `.sql` imports carry no types. A person never edits it: a schema change is a new migration from `pnpm db:generate`, and the Gate's `drizzle-kit check` fails an inconsistent folder.

`esbuild` stays in `allowBuilds` as `false`: drizzle-kit calls it through its JS API, and the platform binary comes from the optional dependency.

## Considered options

- **`src/modules/database/`.** It matches the other features, but the lint owner path would need a change in the shared config for no gain.
- **Format and lint the generated files.** Every `pnpm db:generate` would leave a diff the formatter then rewrites.

## Consequences

- `database`: a second `openDatabaseSync` outside `src/db/client.ts` fails lint.
- A hand edit in `src/db/migrations/` meets no lint and no formatter, so a review reads it in the diff.
