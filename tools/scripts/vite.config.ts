import { defineProject } from "vite-plus";
import type { UserWorkspaceConfig } from "vite-plus";

import { base } from "../../pack.base.ts";

// A command on Node and two subpaths: `bin` names the built `cli.js`, which `exports` leaves out,
// `./store` is the modules the command runs and `./store/testing` the fake `asc` for an app's tests.
// The command is `bascripts`, not the package's name, so `bin` names it.
const config: UserWorkspaceConfig = defineProject({
  pack: {
    ...base,
    platform: "node",
    fixedExtension: false,
    entry: {
      cli: "src/cli.ts",
      store: "src/store/index.ts",
      "store/testing": "src/store/testing.ts",
    },
    exports: {
      bin: { bascripts: "src/cli.ts" },
      exclude: ["cli"],
      // The first entry left is the package's `.`; its modules go under `./store`, and `.` stays empty.
      customExports: (exports: Record<string, string>) => {
        const { ".": store, ...rest } = exports;
        return { "./store": store, ...rest };
      },
    },
  },
  test: { isolate: false, include: ["src/**/*.test.ts"] },
});

export default config;
