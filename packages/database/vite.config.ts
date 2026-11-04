import { defineProject } from "vite-plus";

import { base } from "../../pack.base.ts";

export default defineProject({
  pack: {
    ...base,
    entry: { index: "src/index.ts", testing: "src/testing/index.ts" },
    // The `./testing` entry runs on Node and opens `node:sqlite`; the app's entry stays neutral.
    deps: { ...base.deps, neverBundle: [/^node:/] },
  },
  plugins: [
    {
      // drizzle-kit's `migrations.js` imports each `.sql` file, which the app's Babel inlines as text.
      name: "sql-as-text",
      transform(code, id) {
        if (!id.endsWith(".sql")) {
          return null;
        }
        return { code: `export default ${JSON.stringify(code)};`, map: null };
      },
    },
  ],
  test: {
    // The migration gate renders into a DOM.
    environment: "happy-dom",
    include: ["src/**/*.test.{ts,tsx}"],
    setupFiles: ["./test/setup.ts"],
  },
});
