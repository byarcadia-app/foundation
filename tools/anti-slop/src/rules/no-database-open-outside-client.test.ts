import { RuleTester } from "oxlint/plugins-dev";

import { noDatabaseOpenOutsideClientRule } from "./no-database-open-outside-client.ts";

// A relative `filename` sits under the tester's `cwd`, which stands for the app's root.
const owner = "src/db/client.ts";
const otherFile = "src/db/queries/posts.ts";
const movedOwner = "app/database.ts";
const options = [{ owner: movedOwner }];
const errors = [{ messageId: "databaseOpenOutsideClient", data: { owner } }];
const movedErrors = [{ messageId: "databaseOpenOutsideClient", data: { owner: movedOwner } }];

new RuleTester().run("no-database-open-outside-client", noDatabaseOpenOutsideClientRule, {
  valid: [
    {
      name: "a named import in the owner",
      code: 'import { openDatabaseSync } from "expo-sqlite";',
      filename: owner,
    },
    {
      name: "SQLiteProvider and openDatabaseAsync in the owner",
      code: 'import { SQLiteProvider, openDatabaseAsync } from "expo-sqlite";',
      filename: owner,
    },
    {
      name: "a namespace import in the owner",
      code: 'import * as SQLite from "expo-sqlite";',
      filename: owner,
    },
    {
      name: "a require in the owner",
      code: 'const { openDatabaseSync } = require("expo-sqlite");',
      filename: owner,
    },
    {
      name: "a named import in the owner the option sets",
      code: 'import { openDatabaseSync } from "expo-sqlite";',
      filename: movedOwner,
      options,
    },
    {
      name: "an owner option written with a leading `./`",
      code: 'import { openDatabaseSync } from "expo-sqlite";',
      filename: movedOwner,
      options: [{ owner: `./${movedOwner}` }],
    },
    {
      name: "another export by name",
      code: 'import { useSQLiteContext } from "expo-sqlite";',
      filename: otherFile,
    },
    {
      name: "an in-memory database from bytes",
      code: 'import { deserializeDatabaseAsync, deserializeDatabaseSync } from "expo-sqlite";',
      filename: otherFile,
    },
    {
      name: "a type import",
      code: 'import type { SQLiteDatabase } from "expo-sqlite";',
      filename: otherFile,
    },
    {
      name: "a type-only namespace import",
      code: 'import type * as SQLite from "expo-sqlite";',
      filename: otherFile,
    },
    {
      name: "a type-only specifier",
      code: 'import { type openDatabaseSync } from "expo-sqlite";',
      filename: otherFile,
    },
    {
      name: "a re-export of another export",
      code: 'export { useSQLiteContext } from "expo-sqlite";',
      filename: otherFile,
    },
    {
      name: "the same name from another module",
      code: 'import { openDatabaseSync } from "./fake-sqlite";',
      filename: otherFile,
    },
    {
      name: "a require of another module",
      code: 'const { openDatabaseSync } = require("./fake-sqlite");',
      filename: otherFile,
    },
  ],
  invalid: [
    {
      name: "a named import",
      code: 'import { openDatabaseSync } from "expo-sqlite";',
      filename: otherFile,
      errors,
    },
    {
      name: "under another local name",
      code: 'import { openDatabaseSync as open } from "expo-sqlite";',
      filename: otherFile,
      errors,
    },
    {
      name: "beside another export",
      code: 'import { openDatabaseSync, useSQLiteContext } from "expo-sqlite";',
      filename: otherFile,
      errors,
    },
    {
      name: "a namespace import",
      code: 'import * as SQLite from "expo-sqlite";',
      filename: otherFile,
      errors,
    },
    {
      name: "a require",
      code: 'const { openDatabaseSync } = require("expo-sqlite");',
      filename: otherFile,
      errors,
    },
    {
      name: "a dynamic import",
      code: 'const SQLite = await import("expo-sqlite");',
      filename: otherFile,
      errors,
    },
    {
      name: "a re-export",
      code: 'export { openDatabaseSync } from "expo-sqlite";',
      filename: otherFile,
      errors,
    },
    {
      name: "a re-export of everything",
      code: 'export * from "expo-sqlite";',
      filename: otherFile,
      errors,
    },
    {
      name: "openDatabaseAsync by name",
      code: 'import { openDatabaseAsync } from "expo-sqlite";',
      filename: otherFile,
      errors,
    },
    {
      name: "SQLiteProvider by name",
      code: 'import { SQLiteProvider } from "expo-sqlite";',
      filename: otherFile,
      errors,
    },
    {
      name: "a re-export of SQLiteProvider and openDatabaseAsync",
      code: 'export { SQLiteProvider, openDatabaseAsync as open } from "expo-sqlite";',
      filename: otherFile,
      errors: [...errors, ...errors],
    },
    {
      name: "a file named like the owner in another directory",
      code: 'import { openDatabaseSync } from "expo-sqlite";',
      filename: `packages/legacy/${owner}`,
      errors,
    },
    {
      name: "the default owner once the option moves it",
      code: 'import { openDatabaseSync } from "expo-sqlite";',
      filename: owner,
      options,
      errors: movedErrors,
    },
    {
      name: "a namespace import outside the owner the option sets",
      code: 'import * as SQLite from "expo-sqlite";',
      filename: otherFile,
      options,
      errors: movedErrors,
    },
  ],
});
