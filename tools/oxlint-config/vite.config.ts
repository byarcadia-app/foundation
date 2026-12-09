import { defineProject } from "vite-plus";
import type { UserWorkspaceConfig } from "vite-plus";

import { base } from "../../pack.base.ts";

// The config object and the Layer overrides, each built to `dist`.
const config: UserWorkspaceConfig = defineProject({
  pack: { ...base, entry: { index: "src/index.ts", layers: "src/layers.ts" } },
});

export default config;
