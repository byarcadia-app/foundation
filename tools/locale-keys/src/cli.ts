#!/usr/bin/env node
import { localeKeys } from "#src/locale-keys.ts";

function run(args: string[]): number {
  if (args.length > 0) {
    console.error("Usage: locale-keys");
    return 2;
  }
  const { ok, lines } = localeKeys(process.cwd());
  const print = ok ? console.log : console.error;
  for (const line of lines) {
    print(`locale-keys: ${line}`);
  }
  return ok ? 0 : 1;
}

try {
  process.exitCode = run(process.argv.slice(2));
} catch (error) {
  console.error(`locale-keys: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
}
