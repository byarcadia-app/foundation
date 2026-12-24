import { parseArgs } from "node:util";

import { runCli } from "@byarcadia-app/tool-shared/command";

import { newApp } from "./new-app.ts";
import type { Options } from "./new-app.ts";
import { runner } from "./process.ts";
import { describe, fetchReleases } from "./release.ts";
import { setUp, setupSteps } from "./setup.ts";

/** One path and the two options, or `undefined` for any other list. */
function parse(args: string[]): Options | undefined {
  try {
    const { values, positionals } = parseArgs({
      args,
      allowPositionals: true,
      options: { name: { type: "string" }, "bundle-id": { type: "string" } },
    });
    const [path] = positionals;
    return positionals.length === 1 && path !== undefined
      ? { path, name: values.name, bundleId: values["bundle-id"] }
      : undefined;
  } catch {
    return undefined;
  }
}

function run(options: Options): number {
  const root = process.cwd();
  const unfetched = fetchReleases(root);
  if (unfetched !== undefined) {
    console.error(
      `The tags of origin are not fetched, so this takes the newest one of this clone.`,
    );
    console.error(unfetched);
  }
  const { app, identity, release } = newApp(root, options);
  console.log(
    `${app}: ${identity.name} (${identity.bundleId}), from the Starter of the release ${describe(release)}.`,
  );
  const left = setUp(app, setupSteps, runner(root));
  if (left.length === 0) {
    console.log(`${app} is ready.`);
    return 0;
  }
  console.error(`The app is made, but these did not finish. Run each again:`);
  for (const command of left) {
    console.error(`  cd ${JSON.stringify(app)} && ${command}`);
  }
  return 1;
}

runCli({
  usage: "Usage: pnpm new-app <path> [--name <display name>] [--bundle-id <id>]",
  parse,
  run,
  errorPrefix: "new-app: ",
});
