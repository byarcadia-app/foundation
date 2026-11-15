#!/usr/bin/env node
import { noArguments, runCli } from "@byarcadia-app/tool-shared/command";

import { localeKeys } from "./locale-keys.ts";

runCli({
  usage: "Usage: locale-keys",
  parse: noArguments,
  run: () => {
    const { ok, lines } = localeKeys(process.cwd());
    const print = ok ? console.log : console.error;
    for (const line of lines) {
      print(`locale-keys: ${line}`);
    }
    return ok ? 0 : 1;
  },
  errorPrefix: "locale-keys: ",
});
