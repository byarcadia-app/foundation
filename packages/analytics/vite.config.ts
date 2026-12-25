import { defineProject } from "vite-plus";

import { base } from "../../pack.base.ts";

export default defineProject({
  pack: { ...base, entry: "src/index.ts" },
  test: {
    isolate: false,
    // `renderHook` renders into a DOM.
    environment: "happy-dom",
    include: ["src/**/*.test.{ts,tsx}"],
    setupFiles: ["./test/setup.ts"],
    restoreMocks: true,
    // A test of a development build stubs `__DEV__`, the global React Native sets.
    unstubGlobals: true,
  },
});
