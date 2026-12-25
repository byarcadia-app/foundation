import { defineProject } from "vite-plus";
import type { UserWorkspaceConfig } from "vite-plus";

// `BUNDLE_CHECK_METRO=1` selects the tests that run Metro, which only the release runs. Without
// it they stay out, so the Gate's `vp test run` runs no Metro export.
const metro = process.env.BUNDLE_CHECK_METRO === "1";

// Private and never packed: `pnpm bundle-check` runs `src/cli.ts` with Node, which strips the types.
const config: UserWorkspaceConfig = defineProject({
  test: {
    isolate: false,
    include: metro ? ["src/**/*.metro.test.ts"] : ["src/**/*.test.ts"],
    exclude: metro ? [] : ["src/**/*.metro.test.ts"],
    // Each test packs a Package and runs Metro, which outlasts the default five seconds.
    testTimeout: 120_000,
  },
});

export default config;
