import { defineProject } from "vite-plus";
import type { UserWorkspaceConfig } from "vite-plus";

import { base } from "../../pack.base.ts";

const config: UserWorkspaceConfig = defineProject({
  pack: { ...base, entry: "src/index.ts" },
  test: { setupFiles: ["./vitest.setup.ts"] },
});

export default config;
