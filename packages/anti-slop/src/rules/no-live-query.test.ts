import { RuleTester } from "oxlint/plugins-dev";

import { noLiveQueryRule } from "./no-live-query.ts";

const errors = [{ messageId: "liveQuery" }];

new RuleTester().run("no-live-query", noLiveQueryRule, {
  valid: [
    { name: "another drizzle export", code: 'import { eq } from "drizzle-orm";' },
    {
      name: "the same name from another module",
      code: 'import { useLiveQuery } from "./live-query";',
    },
    {
      name: "a namespace import of the schema builders",
      code: 'import * as t from "drizzle-orm/sqlite-core";',
    },
    { name: "a require of the core", code: 'const { sql } = require("drizzle-orm");' },
    {
      name: "a dynamic import of the migrator",
      code: 'const { migrate } = await import("drizzle-orm/expo-sqlite/migrator");',
    },
    { name: "a re-export of another drizzle export", code: 'export { sql } from "drizzle-orm";' },
    {
      name: "a re-export of the schema builders",
      code: 'export * from "drizzle-orm/sqlite-core";',
    },
  ],
  invalid: [
    {
      name: "the expo-sqlite driver",
      code: 'import { useLiveQuery } from "drizzle-orm/expo-sqlite";',
      errors,
    },
    {
      name: "under another local name",
      code: 'import { useLiveQuery as live } from "drizzle-orm/expo-sqlite";',
      errors,
    },
    {
      name: "a namespace import",
      code: 'import * as driver from "drizzle-orm/expo-sqlite";',
      errors,
    },
    {
      name: "a require",
      code: 'const { useLiveQuery } = require("drizzle-orm/expo-sqlite");',
      errors,
    },
    {
      name: "a dynamic import",
      code: 'const driver = await import("drizzle-orm/expo-sqlite");',
      errors,
    },
    {
      name: "a namespace import of the module that defines it",
      code: 'import * as live from "drizzle-orm/expo-sqlite/query";',
      errors,
    },
    {
      name: "a re-export",
      code: 'export { useLiveQuery as useLive } from "drizzle-orm/expo-sqlite";',
      errors,
    },
    { name: "a re-export of everything", code: 'export * from "drizzle-orm/expo-sqlite";', errors },
    {
      name: "a re-export as a namespace",
      code: 'export * as driver from "drizzle-orm/expo-sqlite";',
      errors,
    },
  ],
});
