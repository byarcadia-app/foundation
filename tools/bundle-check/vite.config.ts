import { defineProject } from "vite-plus";
import type { UserWorkspaceConfig } from "vite-plus";

// Private and never packed: the Gate runs `src/cli.ts` with Node, which strips the types.
const config: UserWorkspaceConfig = defineProject({
  test: {
    include: ["src/**/*.test.ts"],
    // Each test packs a Package and runs Metro, which outlasts the default five seconds.
    testTimeout: 120_000,
  },
});

export default config;
