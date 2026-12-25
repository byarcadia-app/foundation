import { defineProject } from "vite-plus";
import type { UserWorkspaceConfig } from "vite-plus";

import { base } from "../../pack.base.ts";

// oxlint loads the plugin on Node, so a rule may import Node's built-in modules. The `.js` and
// `.d.ts` extensions are those of every unit, which `api-report` reads.
const config: UserWorkspaceConfig = defineProject({
  pack: { ...base, platform: "node", fixedExtension: false, entry: "src/index.ts" },
  test: { isolate: false, setupFiles: ["./vitest.setup.ts"] },
});

export default config;
