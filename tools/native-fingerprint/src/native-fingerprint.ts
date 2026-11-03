import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import * as z from "zod/mini";

import { readApp } from "#src/expo.ts";
import { changes, summarize } from "#src/summary.ts";
import type { Summary } from "#src/summary.ts";

/** `check` compares; `write` records unless the surface moved under the recorded version; `force` records. */
export type Mode = "check" | "write" | "force";

export type Outcome = { ok: boolean; message: string };

const RECORD = "native-fingerprint.json";

type FingerprintRecord = Summary & { version: string };

// The annotation fails the type check when the schema and the summary `summarize` returns drift apart.
const recordSchema: z.ZodMiniType<FingerprintRecord, FingerprintRecord> = z.object({
  version: z.string(),
  hash: z.string(),
  sources: z.record(z.string(), z.string()),
});

function readRecord(root: string): FingerprintRecord | undefined {
  const path = join(root, RECORD);
  if (!existsSync(path)) {
    return undefined;
  }
  const text = readFileSync(path, "utf8");
  try {
    return recordSchema.parse(JSON.parse(text));
  } catch (error) {
    throw new Error(
      `${RECORD} is not a record native-fingerprint wrote; \`native-fingerprint --write --force\` records it anew.`,
      { cause: error },
    );
  }
}

export async function nativeFingerprint(root: string, mode: Mode): Promise<Outcome> {
  const { version, sources } = await readApp(root);
  const current = summarize(sources);
  // `force` replaces the record whatever it holds, one a merge left conflicted included.
  const recorded = mode === "force" ? undefined : readRecord(root);
  const sameVersion = recorded?.version === version;

  if (sameVersion && recorded.hash !== current.hash && mode !== "force") {
    return {
      ok: false,
      message: [
        `the native surface changed under version ${version}:`,
        ...changes(recorded.sources, current.sources),
        "An update built now would reach binaries without it: bump `version` in the app config, then run `native-fingerprint --write`.",
        ...(mode === "write"
          ? [
              "Only for a release of a native package that changed no native code: `native-fingerprint --write --force`.",
            ]
          : []),
      ].join("\n"),
    };
  }
  if (mode !== "check") {
    const record: FingerprintRecord = { version, hash: current.hash, sources: current.sources };
    writeFileSync(join(root, RECORD), `${JSON.stringify(record, null, 2)}\n`);
    return { ok: true, message: `recorded ${current.hash.slice(0, 12)} for version ${version}.` };
  }
  if (recorded === undefined) {
    return {
      ok: false,
      message: `${RECORD} is missing; \`native-fingerprint --write\` records it.`,
    };
  }
  if (!sameVersion) {
    return {
      ok: false,
      message: `version is ${version} and ${RECORD} records ${recorded.version}; \`native-fingerprint --write\` records it.`,
    };
  }
  return { ok: true, message: `the native surface matches version ${version}.` };
}
