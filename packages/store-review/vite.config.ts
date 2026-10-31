import { join } from "node:path";

import { defineProject } from "vite-plus";

import { base } from "../../pack.base.ts";

export default defineProject({
  pack: { ...base, entry: "src/index.ts" },
  resolve: {
    alias: [
      // react-native ships Flow source Node cannot load: the tests swap it for a stand-in under `test/`.
      { find: /^react-native$/, replacement: join(import.meta.dirname, "test/react-native.ts") },
    ],
  },
  test: {
    include: ["src/**/*.test.ts"],
    restoreMocks: true,
  },
});
