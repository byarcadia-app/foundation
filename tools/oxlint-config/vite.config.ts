import { defineProject } from "vite-plus";
import type { UserWorkspaceConfig } from "vite-plus";

import { base } from "../../pack.base.ts";

// The config object, built to `dist` and typed as oxlint's `OxlintConfig`.
const config: UserWorkspaceConfig = defineProject({
  pack: { ...base, entry: "src/index.ts" },
});

export default config;
