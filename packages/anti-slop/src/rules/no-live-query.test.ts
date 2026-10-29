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
  ],
});
