import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

import { parseManifest } from "@byarcadia-app/tool-shared/units";
import * as z from "zod/mini";

import { git } from "./process.ts";
import { show } from "./sources.ts";
import type { Manifest } from "./sources.ts";

/** Where a commit holds what an app with analytics has beyond the Starter. */
const option = "tools/new-app/template/analytics";

/** Text the Starter holds once, and what an app with analytics holds in its place. */
export const analyticsEdits = `${option}/edits.json`;

const editsSchema = z.array(z.object({ file: z.string(), at: z.string(), becomes: z.string() }));

type Edit = z.output<typeof editsSchema>[number];

function apply(directory: string, { file, at, becomes }: Edit): void {
  const path = join(directory, file);
  const parts = readFileSync(path, "utf8").split(at);
  if (parts.length !== 2) {
    throw new Error(
      `starter/${file} does not hold ${JSON.stringify(at)} exactly once, where analytics goes in (${analyticsEdits})`,
    );
  }
  writeFileSync(path, parts.join(becomes));
}

/**
 * Wires `@byarcadia-app/analytics` into the copy of the Starter at `directory`, before the copy takes
 * the app's name. The edits and the new files are read at `ref`, as the Starter is, so they match it.
 */
export function addAnalytics(root: string, ref: string, directory: string): void {
  const edits = parseManifest(editsSchema, analyticsEdits, show(root, ref, analyticsEdits));
  for (const edit of edits) {
    apply(directory, edit);
  }
  // Each new file lies at its path in the app, plus `.template`.
  const sources = `${option}/src/`;
  for (const file of git(root, ["ls-tree", "-r", "--name-only", ref, "--", sources]).split("\n")) {
    const path = join(directory, file.slice(option.length + 1, -".template".length));
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, show(root, ref, file));
  }
}

/** The Starter's `package.json` with the Package and PostHog, each as the Starter names a version. */
export function withAnalytics(starter: Manifest): Manifest {
  const dependencies = {
    ...starter.dependencies,
    "@byarcadia-app/analytics": "workspace:*",
    "posthog-react-native": "catalog:",
  };
  return {
    ...starter,
    dependencies: Object.fromEntries(
      Object.entries(dependencies).toSorted(([first], [second]) => first.localeCompare(second)),
    ),
  };
}
