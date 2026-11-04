import { defineProject } from "vite-plus";
import type { UserWorkspaceConfig } from "vite-plus";

// Private and never packed: `pnpm new-package` runs `src/cli.ts` with Node, which strips the types.
const config: UserWorkspaceConfig = defineProject({
  test: { include: ["src/**/*.test.ts"] },
});

export default config;
