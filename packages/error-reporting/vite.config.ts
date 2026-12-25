import { join } from "node:path";

import { defineProject } from "vite-plus";

import { base } from "../../pack.base.ts";

export default defineProject({
  pack: { ...base, entry: "src/index.ts" },
  resolve: {
    alias: [
      // The SDK loads React Native and its native module, which Node cannot: the tests swap it for
      // the stand-in under `test/`.
      {
        find: /^@sentry\/react-native$/,
        // Not `new URL(…)`: this file's type check sees React Native's `URL`, which Node refuses.
        replacement: join(import.meta.dirname, "test/fake-sentry.ts"),
      },
    ],
  },
  test: {
    isolate: false,
    // The boundary renders into a DOM.
    environment: "happy-dom",
    include: ["src/**/*.test.{ts,tsx}"],
    setupFiles: ["./test/setup.ts"],
    clearMocks: true,
    restoreMocks: true,
    // Each test stubs `__DEV__`, the global React Native sets to tell a development build apart.
    unstubGlobals: true,
  },
});
