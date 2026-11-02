import { defineProject } from "vite-plus";
import type { UserWorkspaceConfig } from "vite-plus";

import { base } from "../../pack.base.ts";

// The typed entry; `preset.json` ships beside it, as `.oxlintrc.json` extends it by path.
const config: UserWorkspaceConfig = defineProject({
  pack: { ...base, entry: "src/index.ts" },
});

export default config;
