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
    ],
  },
  test: {
    isolate: false,
    environment: "happy-dom",
    include: ["src/**/*.test.{ts,tsx}"],
    setupFiles: ["./test/setup.ts"],
  },
});
