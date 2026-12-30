import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    // The `@/*` path of `tsconfig.json`, which Metro reads through Expo and vitest does not.
    alias: [{ find: /^@\//, replacement: fileURLToPath(new URL("src/", import.meta.url)) }],
  },
  test: {
    include: ["*.test.ts", "src/**/*.test.ts"],
    // UTC+14, far from the tests' own, so code that reads the machine's zone fails.
    env: { TZ: "Pacific/Kiritimati" },
  },
});
