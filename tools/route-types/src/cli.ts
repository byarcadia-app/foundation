#!/usr/bin/env node
import { declaration, generateRouteTypes } from "#src/route-types.ts";

function run(args: string[]): void {
  if (args.length > 0) {
    console.error("Usage: route-types");
    process.exitCode = 2;
    return;
  }
  const generation = generateRouteTypes(process.cwd());
  // The generator writes after its debounce and logs a failure instead of throwing it.
  process.once("beforeExit", () => {
    if (generation.written()) {
      console.log(`route-types: wrote ${declaration}`);
      return;
    }
    console.error(`route-types: Expo's generator wrote nothing to ${declaration}.`);
    process.exitCode = 1;
  });
}

try {
  run(process.argv.slice(2));
} catch (error) {
  console.error(`route-types: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
}
