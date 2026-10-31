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
      // react-native-purchases needs its native module: the tests swap it for the `./testing` entry,
      // as a Consumer App's tests do.
      { find: /^react-native-purchases$/, replacement: fromHere("./src/testing/index.ts") },
    ],
  },
  test: {
    environment: "happy-dom",
    include: ["src/**/*.test.{ts,tsx}"],
    setupFiles: ["./test/setup.ts"],
  },
});
