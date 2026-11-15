import { spawnSync } from "node:child_process";

import { runCli } from "@byarcadia-app/tool-shared/command";

import { newPackage } from "./new-package.ts";

/** The one argument, the Package's name, or `undefined` for any other list. */
function packageName(args: string[]): string | undefined {
  const [name] = args;
  return args.length === 1 && name !== undefined && !name.startsWith("-") ? name : undefined;
}

function run(name: string): number {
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

runCli({ usage: "Usage: pnpm new-package <name>", parse: packageName, run });
