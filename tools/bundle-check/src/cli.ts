import { fileURLToPath } from "node:url";

import { bundleCheck } from "#src/bundle-check.ts";

/** Foundation's root, whose `packages/` the check packs. */
const root = fileURLToPath(new URL("../../../", import.meta.url));

const usage = "Usage: pnpm bundle-check";

const failure =
  'The packed Packages do not bundle with Metro for iOS: an `exports` target a tarball lacks, a module the fixture does not install, or a Node builtin ("What fails it" in tools/bundle-check/README.md).';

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
