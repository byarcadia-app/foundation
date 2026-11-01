import { fileURLToPath } from "node:url";

import { defineProject } from "vite-plus";

import { base } from "../../pack.base.ts";

const fromHere = (path: string): string => fileURLToPath(new URL(path, import.meta.url));

export default defineProject({
  pack: { ...base, entry: "src/index.ts" },
  resolve: {
    alias: [
      // Uniwind loads React Native and its stylesheet runtime, which Node cannot run: the tests swap
      // it for a stand-in under `test/`.
      { find: /^uniwind$/, replacement: fromHere("./test/uniwind.ts") },
    ],
  },
  test: {
    // `renderHook` renders into a DOM.
    environment: "happy-dom",
    include: ["src/**/*.test.{ts,tsx}"],
    setupFiles: ["./test/setup.ts"],
  },
});
