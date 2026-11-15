import { fileURLToPath } from "node:url";

import { noArguments, runCli } from "@byarcadia-app/tool-shared/command";

import { bundleCheck } from "./bundle-check.ts";

/** Foundation's root, whose `packages/` the check packs. */
const root = fileURLToPath(new URL("../../../", import.meta.url));

const failure =
  'The packed Packages do not bundle with Metro for iOS: an `exports` target a tarball lacks, a module the fixture does not install, or a Node builtin ("What fails it" in tools/bundle-check/README.md).';

runCli({
  usage: "Usage: pnpm bundle-check",
  parse: noArguments,
  run: () => {
    const { ok, output } = bundleCheck(root);
    if (ok) {
      return 0;
    }
    console.error(output);
    console.error(failure);
    return 1;
  },
});
