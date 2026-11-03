import { defineProject } from "vite-plus";

import { base } from "../../pack.base.ts";

export default defineProject({
  pack: {
    ...base,
    entry: { index: "src/index.ts", testing: "src/testing/index.ts" },
    // The `./testing` entry runs on Node and opens `node:sqlite`; the app's entry stays neutral.
    deps: { ...base.deps, neverBundle: [/^node:/] },
  },
  test: {
    include: ["src/**/*.test.ts"],
  },
});
