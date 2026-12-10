#!/usr/bin/env node
import { runCli } from "@byarcadia-app/tool-shared/command";

import { mcpSetup } from "./mcp-setup.ts";
import { skillsSync } from "./skills-sync.ts";
import { isStoreCommand, runStoreCommand } from "./store/cli.ts";
import { types } from "./types.ts";

type Subcommand = (root: string) => number;

const SUBCOMMANDS: Record<string, Subcommand> = {
  "mcp setup": mcpSetup,
  "skills sync": skillsSync,
  types,
};

const [group, ...rest] = process.argv.slice(2);

// A store command takes flags and runs async, so it leaves the one-word `runCli` path.
if (group === "store" && isStoreCommand(rest[0])) {
  process.exitCode = await runStoreCommand(rest, process.cwd());
} else {
  runCli({
    usage:
      "Usage: bascripts mcp setup | skills sync | types | store listing | store shots | store pricing",
    parse: (args) => {
      const subcommand = args.join(" ");
      return Object.hasOwn(SUBCOMMANDS, subcommand) ? SUBCOMMANDS[subcommand] : undefined;
    },
    run: (subcommand) => subcommand(process.cwd()),
    errorPrefix: "bascripts: ",
  });
}
