import { defineProject } from "vite-plus";
import type { UserWorkspaceConfig } from "vite-plus";

// Private and never packed: `pnpm new-app` runs `src/cli.ts` with Node, which strips the types.
const config: UserWorkspaceConfig = defineProject({
  // A test makes a git repository and reads its catalog with pnpm, which outlasts five seconds.
  test: { isolate: false, include: ["src/**/*.test.ts"], testTimeout: 30_000 },
});

export default config;
