import { fileURLToPath } from "node:url";

import { defineProject } from "vite-plus";

import { base } from "../../pack.base.ts";

const fromHere = (path: string): string => fileURLToPath(new URL(path, import.meta.url));

export default defineProject({
  pack: {
    ...base,
    entry: "src/index.ts",
    exports: {
      // The stylesheet the app imports beside `heroui-native/styles`; it ships beside `dist`.
      customExports: (exports) => ({ ...exports, "./styles": "./styles.css" }),
    },
  },
  resolve: {
    alias: [
      // The Gate tests before it builds, so the re-exported Packages load from their source.
      {
        find: /^@byarcadia-app\/accessibility$/,
        replacement: fromHere("../accessibility/src/index.ts"),
      },
      {
        find: /^@byarcadia-app\/color-scheme$/,
        replacement: fromHere("../color-scheme/src/index.ts"),
      },
      { find: /^@byarcadia-app\/haptics$/, replacement: fromHere("../haptics/src/index.ts") },
      // HeroUI, React Native, its keyboard and safe-area libraries, Reanimated and Uniwind load
      // native code or Flow source Node cannot run: the tests swap each for a stand-in under `test/`.
      { find: /^heroui-native$/, replacement: fromHere("./test/heroui-native.tsx") },
      { find: /^react-native$/, replacement: fromHere("./test/react-native.tsx") },
      {
        find: /^react-native-keyboard-controller$/,
        replacement: fromHere("./test/keyboard-controller.tsx"),
      },
      { find: /^react-native-reanimated$/, replacement: fromHere("./test/reanimated.ts") },
      {
        find: /^react-native-safe-area-context$/,
        replacement: fromHere("./test/safe-area-context.ts"),
      },
      { find: /^uniwind$/, replacement: fromHere("./test/uniwind.ts") },
    ],
  },
  test: {
    // Testing Library renders into a DOM.
    environment: "happy-dom",
    include: ["src/**/*.test.{ts,tsx}"],
    setupFiles: ["./test/setup.ts"],
  },
});
