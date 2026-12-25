import { join } from "node:path";

import { defineProject } from "vite-plus";

import { base } from "../../pack.base.ts";

export default defineProject({
  pack: {
    ...base,
    // The app's entry loads neither React nor React Native, so an app's Node tests import it as is.
    entry: { index: "src/index.ts", react: "src/react/index.ts" },
  },
  resolve: {
    alias: [
      // react-native ships Flow source Node cannot load: the tests swap it for a stand-in under `test/`.
      { find: /^react-native$/, replacement: join(import.meta.dirname, "test/react-native.ts") },
    ],
  },
  test: {
    isolate: false,
    // `renderHook` renders into a DOM.
    environment: "happy-dom",
    include: ["src/**/*.test.ts"],
    setupFiles: ["./test/setup.ts"],
    // A zone with daylight saving time, so the suite meets days of 23 and 25 hours on any machine.
    env: { TZ: "Europe/Warsaw" },
  },
});
