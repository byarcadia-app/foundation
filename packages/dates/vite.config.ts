import { defineProject } from "vite-plus";

import { base } from "../../pack.base.ts";

export default defineProject({
  pack: { ...base, entry: "src/index.ts" },
  test: {
    include: ["src/**/*.test.ts"],
    // A zone with daylight saving time, so the suite meets days of 23 and 25 hours on any machine.
    env: { TZ: "Europe/Warsaw" },
  },
});
