import { noArguments, runCli } from "@byarcadia-app/tool-shared/command";

import { checkCatalog } from "./catalog-check.ts";

runCli({
  usage: "Usage: pnpm catalog-check",
  parse: noArguments,
  run: () => {
    const problems = checkCatalog(process.cwd());
    for (const problem of problems) {
      console.error(problem);
    }
    return problems.length > 0 ? 1 : 0;
  },
});
