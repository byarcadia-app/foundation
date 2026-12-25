import { defineProject } from "vite-plus";

import { base } from "../../pack.base.ts";

export default defineProject({
  pack: { ...base, entry: "src/index.ts" },
  test: { isolate: false, include: ["src/**/*.test.ts"] },
});
