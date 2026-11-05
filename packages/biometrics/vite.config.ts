import { fileURLToPath } from "node:url";

import { defineProject } from "vite-plus";

import { base } from "../../pack.base.ts";

const fromHere = (path: string): string => fileURLToPath(new URL(path, import.meta.url));

export default defineProject({
  pack: { ...base, entry: { index: "src/index.ts", testing: "src/testing/index.ts" } },
  resolve: {
    alias: [
      // react-native ships Flow source Node cannot load: the tests swap it for a stand-in under `test/`.
      { find: /^react-native$/, replacement: fromHere("./test/react-native.ts") },
      // expo-local-authentication needs its native module: the tests swap it for the `./testing`
      // entry, as a Consumer App's tests do.
      { find: /^expo-local-authentication$/, replacement: fromHere("./src/testing/index.ts") },
    ],
  },
  test: {
    // `renderHook` renders into a DOM.
    environment: "happy-dom",
    include: ["src/**/*.test.{ts,tsx}"],
    setupFiles: ["./test/setup.ts"],
  },
});
