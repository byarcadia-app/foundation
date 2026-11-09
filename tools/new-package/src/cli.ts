import { spawnSync } from "node:child_process";

import { newPackage } from "#src/new-package.ts";

const usage = "Usage: pnpm new-package <name>";

function run(args: string[]): number {
  const [name] = args;
  if (args.length !== 1 || name === undefined || name.startsWith("-")) {
    console.error(usage);
    return 2;
  }
  const written = newPackage(process.cwd(), name);
  // The name moves line lengths, and the catalogue comes out one entry to a line.
  const formatted = spawnSync("vp", ["fmt", ...written], { stdio: "inherit" });
  if (formatted.status !== 0) {
    const cause = formatted.error === undefined ? "" : `: ${formatted.error.message}`;
    console.error(
      `vp fmt failed on ${written.join(" and ")}${cause}. Run it through pnpm, which puts vp on the PATH: pnpm exec vp fmt ${written.join(" ")}`,
    );
    return 1;
  }
  console.log(
    `packages/${name}: copied from templates/package, with its Primitive in .ai/primitives.json. Replace \`example\` with its API, then follow docs/contributing/adding-a-package.md.`,
  );
  return 0;
}

try {
  process.exitCode = run(process.argv.slice(2));
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
