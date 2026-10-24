import { defineProject } from "vite-plus";
import type { UserWorkspaceConfig } from "vite-plus";

const config: UserWorkspaceConfig = defineProject({
  test: { setupFiles: ["./vitest.setup.ts"] },
});

export default config;
