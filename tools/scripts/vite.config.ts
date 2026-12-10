import { defineProject } from "vite-plus";
import type { UserWorkspaceConfig } from "vite-plus";

import { base } from "../../pack.base.ts";

// A command on Node and one subpath: `bin` names the built `cli.js`, which `exports` leaves out, and
// `./store` is the readers the command runs. The command is `bascripts`, not the package's name, so `bin` names it.
// The `.js` and `.d.ts` extensions are those of every unit, which `api-report` reads.
const config: UserWorkspaceConfig = defineProject({
  pack: {
    ...base,
    platform: "node",
    fixedExtension: false,
    entry: { cli: "src/cli.ts", store: "src/store/index.ts" },
    exports: {
      bin: { bascripts: "src/cli.ts" },
      exclude: ["cli"],
      // The one entry left is the package's `.`; the readers go under `./store`, and `.` stays empty.
      customExports: (exports: Record<string, string>) => {
        const { ".": store, ...rest } = exports;
        return { "./store": store, ...rest };
      },
    },
  },
  test: { include: ["src/**/*.test.ts"] },
});

export default config;
