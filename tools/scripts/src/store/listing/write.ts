// The write of a Listing: one `asc metadata apply`, held to the plan the owner read.

import { join } from "node:path";

import * as z from "zod/mini";

import { PLATFORM, type Version } from "#src/store/apply.ts";
import { type Asc, AscError } from "#src/store/asc.ts";
import { withDefault } from "#src/store/defaults.ts";
import { Refusal } from "#src/store/script.ts";

/** What a run reads and writes: `asc`, the Listing's directory and how a person reads its path. */
export type Site = { asc: Asc; root: string; listing: string; shown: string };
export type Aim = { app: string; version: Version };
export type Review = { work: string; planHash: string };

const approvedSchema = z.object({ planHash: z.string() });
// `metadata apply` answers the plan it applied and what came of it; a false or zero value is left out.
const appliedSchema = z.object({
  applied: withDefault(z.boolean(), false),
  total: withDefault(z.number(), 0),
  succeeded: withDefault(z.number(), 0),
  failed: withDefault(z.number(), 0),
});

function fail(message: string): never {
  throw new Refusal(message);
}

/**
 * One `asc metadata apply`, held to the plan the owner read: `approve` records its hash. Never
 * `--allow-deletes`. A failed apply writes its report to ./.asc/ under `work`.
 */
export function applyListing(
  { asc, listing }: Site,
  { app, version }: Aim,
  { work, planHash }: Review,
): void {
  const review = join(work, "review");
  const approved = asc.json(
    ["metadata", "approve", "--review-dir", review, "--all"],
    approvedSchema,
    work,
  );
  if (approved.planHash !== planHash) {
    fail(
      `asc approved plan ${approved.planHash}, not the one read (${planHash}); nothing was changed`,
    );
  }
  const report = `asc's report, when it wrote one, is under ${join(work, ".asc")}`;
  let applied: z.infer<typeof appliedSchema>;
  try {
    applied = asc.json(
      [
        "metadata",
        "apply",
        "--app",
        app,
        "--version",
        version.attributes.versionString,
        "--platform",
        PLATFORM,
        "--dir",
        listing,
        "--review-dir",
        review,
        "--confirm",
      ],
      appliedSchema,
      work,
    );
  } catch (error) {
    if (error instanceof AscError) {
      throw new AscError(`${error.message}; ${report}`);
    }
    throw error;
  }
  if (!applied.applied || applied.failed > 0) {
    fail(
      `asc applied ${applied.succeeded} of ${applied.total} localization(s), ${applied.failed} failed; ${report}`,
    );
  }
  console.log(
    `store listing — applied ${applied.succeeded} of ${applied.total} localization(s) to ${version.attributes.versionString}; run \`bascripts store listing --check\` to read the store back.`,
  );
}
