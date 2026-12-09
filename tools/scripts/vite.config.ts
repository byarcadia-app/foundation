import { defineProject } from "vite-plus";
import type { UserWorkspaceConfig } from "vite-plus";

import { base } from "../../pack.base.ts";

// A command on Node, never imported: `bin` names the built `cli.js`, and `exports` leaves it out.
// The command is `bascripts`, not the package's name, so `bin` names it.
// The `.js` and `.d.ts` extensions are those of every unit, which `api-report` reads.
const config: UserWorkspaceConfig = defineProject({
  pack: {
    ...base,
    platform: "node",
    fixedExtension: false,
    entry: "src/cli.ts",
    exports: { bin: { bascripts: "src/cli.ts" }, exclude: ["cli"] },
  },
  test: { include: ["src/**/*.test.ts"] },
});

export default config;
