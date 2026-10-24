import { fileURLToPath } from "node:url";

import { defineProject } from "vite-plus";

import { base } from "../../pack.base.ts";

const fromHere = (path: string): string => fileURLToPath(new URL(path, import.meta.url));

export default defineProject({
  pack: { ...base, entry: "src/index.ts" },
  resolve: {
    alias: [
      // react-native ships Flow source Node cannot load, and react-native-purchases needs its native
      // module: the tests swap both for stand-ins under `test/`.
      { find: /^react-native$/, replacement: fromHere("./test/react-native.ts") },
      { find: /^react-native-purchases$/, replacement: fromHere("./test/fake-purchases.ts") },
    ],
  },
  test: {
    environment: "happy-dom",
    include: ["src/**/*.test.{ts,tsx}"],
    setupFiles: ["./test/setup.ts"],
  },
});
