import { fileURLToPath } from "node:url";

import { defineProject } from "vite-plus";

import { base } from "../../pack.base.ts";

const fromHere = (path: string): string => fileURLToPath(new URL(path, import.meta.url));

export default defineProject({
  pack: {
    ...base,
    entry: {
      index: "src/index.ts",
      metro: "src/metro/index.ts",
      testing: "src/testing/index.ts",
    },
    // The app's and the `./testing` entries share `Db`: a chunk without a hash keeps its name in the API report.
    hash: false,
    // The `./testing` entry opens `node:sqlite` and the `./metro` entry reads files, both on Node;
    // the app's entry stays neutral.
    deps: { ...base.deps, neverBundle: [/^node:/] },
  },
  plugins: [
    {
      // drizzle-kit's `migrations.js` imports each `.sql` file, which the app's Babel inlines as text.
      name: "sql-as-text",
      transform(code, id) {
        if (!id.endsWith(".sql")) {
          return null;
        }
        return { code: `export default ${JSON.stringify(code)};`, map: null };
      },
    },
  ],
  resolve: {
    alias: [
      // react-native ships Flow source Node cannot load: the tests swap it for a stand-in under `test/`.
      { find: /^react-native$/, replacement: fromHere("./test/react-native.ts") },
    ],
  },
  test: {
    isolate: false,
    // The migration gate and `renderHook` render into a DOM, and TanStack Query retries only where a
    // `window` exists, as in React Native.
    environment: "happy-dom",
    include: ["src/**/*.test.{ts,tsx}"],
    setupFiles: ["./test/setup.ts"],
  },
});
