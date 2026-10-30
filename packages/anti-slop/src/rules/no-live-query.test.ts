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
  ],
});
