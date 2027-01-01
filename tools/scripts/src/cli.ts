#!/usr/bin/env node
import { runCli } from "@byarcadia-app/tool-shared/command";

import { liveEnvironment, licences, parseLicences } from "./licences/command.ts";
import { mcpSetup } from "./mcp-setup.ts";
import { privacyPromisesCheck } from "./privacy-promises/command.ts";
import { simulator } from "./simulator.ts";
import { skillsSync } from "./skills-sync.ts";
import { isStoreCommand, runStoreCommand } from "./store/cli.ts";
import { types } from "./types.ts";

type Subcommand = (root: string) => number;

const SUBCOMMANDS: Record<string, Subcommand> = {
  "mcp setup": mcpSetup,
  "skills sync": skillsSync,
  "privacy-promises": privacyPromisesCheck,
  types,
};

const USAGE =
  "Usage: bascripts mcp setup | skills sync | types | simulator <agent-device arguments> | licences [--check] [--file <path>] [--standard <dir>] | privacy-promises | store listing | store shots | store pricing | store price-levels | store discounts | store shots-export | store status";

const [group, ...rest] = process.argv.slice(2);

// A store command takes flags and runs async, so it leaves the one-word `runCli` path.
if (group === "store" && isStoreCommand(rest[0])) {
  process.exitCode = await runStoreCommand(rest, process.cwd());
} else {
  runCli({
    usage: USAGE,
    parse: (args) => {
      if (args[0] === "simulator") {
        return (root: string) => simulator(root, args.slice(1));
      }
      if (args[0] === "licences") {
        const options = parseLicences(args.slice(1));
        return options === undefined
          ? undefined
          : (root: string) => licences(root, options, liveEnvironment(root));
      }
      const subcommand = args.join(" ");
      return Object.hasOwn(SUBCOMMANDS, subcommand) ? SUBCOMMANDS[subcommand] : undefined;
    },
    run: (subcommand) => subcommand(process.cwd()),
    errorPrefix: "bascripts: ",
  });
}
