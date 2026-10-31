import { fileURLToPath } from "node:url";

import { defineProject } from "vite-plus";

import { base } from "../../pack.base.ts";

const fromHere = (path: string): string => fileURLToPath(new URL(path, import.meta.url));

export default defineProject({
  pack: { ...base, entry: "src/index.ts" },
  resolve: {
    alias: [
      // The SDK loads React Native, which ships Flow source Node cannot load: the tests swap it for
      // the stand-in under `test/`. The client itself is the fake each test passes in.
      { find: /^posthog-react-native$/, replacement: fromHere("./test/posthog-react-native.ts") },
    ],
  },
  test: {
    // `renderHook` renders into a DOM.
    environment: "happy-dom",
    include: ["src/**/*.test.{ts,tsx}"],
    setupFiles: ["./test/setup.ts"],
    restoreMocks: true,
    // A test of a development build stubs `__DEV__`, the global React Native sets.
    unstubGlobals: true,
  },
});
