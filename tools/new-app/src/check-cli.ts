import { parseArgs } from "node:util";

import { runCli } from "@byarcadia-app/tool-shared/command";

import { changesApp, checkNewApp } from "./check.ts";
import { runner } from "./process.ts";

type Options = { since: string | undefined };

function parse(args: string[]): Options | undefined {
  try {
    const { values } = parseArgs({ args, options: { since: { type: "string" } } });
    return { since: values.since };
  } catch {
    return undefined;
  }
}

function run({ since }: Options): number {
  const root = process.cwd();
  if (since !== undefined && !changesApp(root, since)) {
    console.log(
      `::notice::No app is made: nothing it is made of changed since ${since} (tools/new-app/README.md).`,
    );
    return 0;
  }
  if (checkNewApp(root, runner(root))) {
    return 0;
  }
  console.error("An app made from the Starter of HEAD does not pass its first commit and Gate.");
  return 1;
}

runCli({
  usage: "Usage: pnpm new-app:check [--since <ref>]",
  parse,
  run,
  errorPrefix: "new-app: ",
});
