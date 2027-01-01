import { join } from "node:path";

import { defineProject } from "vite-plus";

import { base } from "../../pack.base.ts";

export default defineProject({
  pack: {
    ...base,
    entry: { index: "src/index.ts", testing: "src/testing/index.ts" },
    // The app's and the `./testing` entries share `BackupCloud`: a chunk without a hash keeps its
    // name in the API report.
    hash: false,
  },
  resolve: {
    alias: [
      // As in an app's tests: the SDK's native module does not load on Node, and the fake stands in.
      {
        find: /^react-native-cloud-storage$/,
        replacement: join(import.meta.dirname, "src/testing/index.ts"),
      },
    ],
  },
  test: { isolate: false, include: ["src/**/*.test.ts"] },
});
