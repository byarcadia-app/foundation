import { defineProject } from "vite-plus";
import type { UserWorkspaceConfig } from "vite-plus";

import { base } from "../../pack.base.ts";

// A command on Node, whose `cli.js` `exports` leaves out, and three subpaths: `./store`, the modules it
// runs, `./store/testing`, a fake `asc`, and `./privacy-promises`, the phrases for a site's check.
// The command is `bascripts`, not the package's name, so `bin` names it.
const config: UserWorkspaceConfig = defineProject({
  pack: {
    ...base,
    platform: "node",
    fixedExtension: false,
    entry: {
      cli: "src/cli.ts",
      store: "src/store/index.ts",
      "privacy-promises": "src/privacy-promises/index.ts",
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
