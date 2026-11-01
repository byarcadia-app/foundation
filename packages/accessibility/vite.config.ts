import { fileURLToPath } from "node:url";

import { defineProject } from "vite-plus";

import { base } from "../../pack.base.ts";

const fromHere = (path: string): string => fileURLToPath(new URL(path, import.meta.url));

export default defineProject({
  pack: { ...base, entry: "src/index.ts" },
  resolve: {
    alias: [
      // react-native ships Flow source Node cannot load, and Reanimated needs its native module: the
      // tests swap each for a stand-in under `test/`.
      { find: /^react-native$/, replacement: fromHere("./test/react-native.ts") },
      { find: /^react-native-reanimated$/, replacement: fromHere("./test/reanimated.ts") },
    ],
  },
  test: {
    // `renderHook` renders into a DOM.
    environment: "happy-dom",
    include: ["src/**/*.test.{ts,tsx}"],
    setupFiles: ["./test/setup.ts"],
  },
});
