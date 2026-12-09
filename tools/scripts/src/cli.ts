#!/usr/bin/env node
import { runCli } from "@byarcadia-app/tool-shared/command";

import { mcpSetup } from "./mcp-setup.ts";
import { skillsSync } from "./skills-sync.ts";
import { types } from "./types.ts";

type Subcommand = (root: string) => number;

const SUBCOMMANDS: Record<string, Subcommand> = {
  "mcp setup": mcpSetup,
  "skills sync": skillsSync,
  types,
};

runCli({
  usage: "Usage: bascripts mcp setup | skills sync | types",
  parse: (args) => {
    const name = args.join(" ");
    return Object.hasOwn(SUBCOMMANDS, name) ? SUBCOMMANDS[name] : undefined;
  },
  run: (subcommand) => subcommand(process.cwd()),
  errorPrefix: "bascripts: ",
});
