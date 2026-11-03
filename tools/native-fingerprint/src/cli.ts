#!/usr/bin/env node
import * as z from "zod/mini";

import { nativeFingerprint } from "#src/native-fingerprint.ts";
import type { Mode } from "#src/native-fingerprint.ts";

// zod/mini loads no locale, and an issue reads "Invalid input" without one.
z.config(z.locales.en());

const usage = "Usage: native-fingerprint [--write [--force]]";

function modeOf(args: string[]): Mode | undefined {
  const flags = new Set(args);
  if (flags.size !== args.length || args.some((arg) => arg !== "--write" && arg !== "--force")) {
    return undefined;
  }
  if (flags.has("--force")) {
    return flags.has("--write") ? "force" : undefined;
  }
  return flags.has("--write") ? "write" : "check";
}

async function run(args: string[]): Promise<number> {
  const mode = modeOf(args);
  if (mode === undefined) {
    console.error(usage);
    return 2;
  }
  const { ok, message } = await nativeFingerprint(process.cwd(), mode);
  if (ok) {
    console.log(`native-fingerprint: ${message}`);
    return 0;
  }
  console.error(`native-fingerprint: ${message}`);
  return 1;
}

try {
  process.exitCode = await run(process.argv.slice(2));
} catch (error) {
  console.error(`native-fingerprint: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
}
