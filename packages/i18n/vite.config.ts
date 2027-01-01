import { defineProject } from "vite-plus";

import { base } from "../../pack.base.ts";

export default defineProject({
  pack: { ...base, entry: { index: "src/index.ts", testing: "src/testing/index.ts" } },
  test: { isolate: false, include: ["src/**/*.test.ts"] },
});
