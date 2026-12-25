import { defineProject } from "vite-plus";
import type { UserWorkspaceConfig } from "vite-plus";

import { base } from "../../pack.base.ts";

// The config object, the Layer overrides, the anti-slop preset and the test harness, each built to `dist`.
const config: UserWorkspaceConfig = defineProject({
  pack: {
    ...base,
    platform: "node",
    fixedExtension: false,
    entry: {
      index: "src/index.ts",
      layers: "src/layers.ts",
      "anti-slop": "src/anti-slop.ts",
      testing: "src/testing.ts",
    },
  },
  test: { isolate: false },
});

export default config;
