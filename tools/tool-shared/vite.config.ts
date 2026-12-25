import { defineProject } from "vite-plus";
import type { UserWorkspaceConfig } from "vite-plus";

// Private and never packed: each Tool imports its `src` and Node strips the types, or the Tool's own
// pack bundles it.
const config: UserWorkspaceConfig = defineProject({
  test: { isolate: false, include: ["src/**/*.test.ts"] },
});

export default config;
