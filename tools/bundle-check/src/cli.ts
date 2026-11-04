import { fileURLToPath } from "node:url";

import { bundleCheck } from "#src/bundle-check.ts";

/** Foundation's root, whose `packages/` the check packs. */
const root = fileURLToPath(new URL("../../../", import.meta.url));

const usage = "Usage: pnpm bundle-check";

const failure =
  "Metro could not bundle the packed Packages for iOS. A module it cannot resolve is a file the tarball lacks, a peer the fixture does not install, or a module no Consumer App has (tools/bundle-check/README.md).";

function run(args: string[]): number {
  if (args.length > 0) {
    console.error(usage);
    return 2;
  }
  const { ok, output } = bundleCheck(root);
  if (ok) {
    return 0;
  }
  console.error(output);
  console.error(failure);
  return 1;
}

try {
  process.exitCode = run(process.argv.slice(2));
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
