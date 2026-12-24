// `bascripts store <command>`: each command runs on the Consumer App whose git top level holds the
// directory it is run in, and answers with the exit code of the entry point that prints a refusal.

import { live, type Tools } from "./apply.ts";
import { main as listing } from "./listing/sync.ts";
import { main as priceLevels } from "./price-levels/command.ts";
import { main as discounts } from "./pricing/discounts.ts";
import { allowSlowPages } from "./pricing/schedule.ts";
import { main as pricing } from "./pricing/sync.ts";
import { repositoryRoot, runScript } from "./script.ts";
import { main as shotsExport } from "./shots-export/command.ts";
import { main as shots } from "./shots/sync.ts";
import { main as status } from "./status/command.ts";

type StoreCommand = (argv: string[], tools: Tools, root: string) => Promise<void>;

const STORE_COMMANDS: Record<string, StoreCommand> = {
  listing,
  shots,
  "shots-export": (argv, _tools, root) => shotsExport(argv, root),
  status: (argv, tools, root) => {
    allowSlowPages();
    return status(argv, tools, root);
  },
  "price-levels": (argv, tools, root) => {
    allowSlowPages();
    return priceLevels(argv, tools, root);
  },
  discounts: (argv, tools, root) => {
    allowSlowPages();
    return discounts(argv, tools, root);
  },
  pricing: (argv, tools, root) => {
    allowSlowPages();
    return pricing(argv, tools, root);
  },
};

/** Whether `bascripts store <name>` is a command. */
export function isStoreCommand(name: string | undefined): name is string {
  return name !== undefined && Object.hasOwn(STORE_COMMANDS, name);
}

/**
 * Runs `bascripts store <args>` from `cwd`, `args` opening with the command's name: 0 when it
 * passes, 1 after the line a refusal or an `asc` failure prints. `tools` is the `asc` on PATH and
 * the process's terminal unless a test hands in its own.
 */
export function runStoreCommand(
  [name = "", ...argv]: string[],
  cwd: string,
  tools: Tools = live(),
): Promise<0 | 1> {
  return runScript(`store ${name}`, () => {
    const command = isStoreCommand(name) ? STORE_COMMANDS[name] : undefined;
    if (command === undefined) {
      throw new Error(`store ${name} is not a command`);
    }
    return command(argv, tools, repositoryRoot(cwd));
  });
}
