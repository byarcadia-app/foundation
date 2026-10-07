import { defineProject } from "vitest/config";
import type { UserWorkspaceConfig } from "vitest/config";

const config: UserWorkspaceConfig = defineProject({
  test: { setupFiles: ["./vitest.setup.ts"] },
});

export default config;
