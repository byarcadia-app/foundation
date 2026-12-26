// The flow every store script runs around what it supplies: the offline checks, the plan, `--check`'s
// verdict, and before the first write the question the owner answers `y`. Also the editable version.

import { createInterface } from "node:readline/promises";

import * as z from "zod/mini";

import { type Asc, ascWith, spawnAsc } from "./asc.ts";
import { Refusal } from "./script.ts";

/** The platform every version, pull, plan and apply names. */
export const PLATFORM = "IOS";

// The states in which App Store Connect lets a version's listing change; a live version is in none.
const EDITABLE = new Set([
  "PREPARE_FOR_SUBMISSION",
  "DEVELOPER_REJECTED",
  "REJECTED",
  "METADATA_REJECTED",
  "READY_FOR_REVIEW",
  "WAITING_FOR_REVIEW",
  "INVALID_BINARY",
]);

export type Version = {
  id: string;
  attributes: {
    versionString: string;
    appVersionState?: string | undefined;
    appStoreState?: string | undefined;
  };
};

const versionSchema: z.ZodMiniType<Version> = z.object({
  id: z.string(),
  attributes: z.object({
    versionString: z.string(),
    appVersionState: z.optional(z.string()),
    appStoreState: z.optional(z.string()),
  }),
});
const versionsSchema = z.object({ data: z.array(versionSchema) });

/** The one version whose listing may change, or why there is none to write to. */
export function editableVersion(versions: Version[]): { version: Version } | { refusal: string } {
  // Apple fills the two state attributes inconsistently (`asc versions list --help`); the deprecated
  // one stands in only where the current one is missing.
  const editable = versions.filter((it) =>
    EDITABLE.has(it.attributes.appVersionState ?? it.attributes.appStoreState ?? ""),
  );
  const [version] = editable;
  if (version === undefined) {
    return {
      refusal: "no version of the app is editable; create the next one in App Store Connect",
    };
  }
  if (editable.length > 1) {
    const strings = editable.map((it) => it.attributes.versionString).join(", ");
    return {
      refusal: `${editable.length} versions are editable (${strings}); the listing is for one, and this script will not guess which`,
    };
  }
  return { version };
}

/**
 * `app`'s one editable version, as App Store Connect lists its iOS versions, or the run ends.
 * `first` when the app has no other version, as before its first release.
 */
export function readRelease(asc: Asc, app: string): { version: Version; first: boolean } {
  const versions = asc.json(
    ["versions", "list", "--app", app, "--platform", PLATFORM, "--paginate"],
    versionsSchema,
  );
  const choice = editableVersion(versions.data);
  if ("refusal" in choice) {
    throw new Refusal(choice.refusal);
  }
  return { version: choice.version, first: versions.data.length === 1 };
}

/** `readRelease`'s version alone. */
export function readEditableVersion(asc: Asc, app: string): Version {
  return readRelease(asc, app).version;
}

/** The terminal a script runs in: whether a person is at it, and what they answer. */
export type Terminal = { isTTY(): boolean; ask(question: string): Promise<string> };

/** The process's own stdin and stdout. */
export const stdio: Terminal = {
  isTTY: () => process.stdin.isTTY,
  async ask(question) {
    const prompt = createInterface({ input: process.stdin, output: process.stdout });
    try {
      return await prompt.question(question);
    } finally {
      prompt.close();
    }
  },
};

/** What a script runs on: `asc` and the terminal. A test hands in its own. */
export type Tools = { asc: Asc; terminal: Terminal };

/** The `asc` on PATH and the process's terminal. */
export const live = (): Tools => ({ asc: ascWith(spawnAsc), terminal: stdio });

/** Which of a store script's three modes runs: the plan with neither flag, `--check`, or `--confirm`. */
export type Mode = { check: boolean; confirm: boolean };

/** The app an apply writes to, as the question before the first write names it. */
export type Target = { name: string; id: string; version?: string };

/** A script's plan: how many changes and refusals it printed, what an apply writes to, and the writes. */
export type Assessment = { drift: number; refusals: number; target: Target; apply: () => void };

/** What the flow runs for one script. */
export type Script = {
  /** The command, `store listing`: what every line it prints opens with. */
  name: string;
  /** What it holds to App Store Connect, as a person reads it: `store/listing`. */
  shown: string;
  /** One change in `--check`'s verdict: `drifting field(s)`. */
  drift: string;
  /** The offline checks, every finding printed; how many there are. */
  offline(): number;
  /** The plan, every change and refusal printed. */
  assess(): Assessment;
};

/** `3 finding(s) and 1 refusal(s)`: the parts whose count is not zero, or null when every one is. */
function counted(parts: { count: number; what: string }[]): string | null {
  const shown = parts.filter((part) => part.count > 0).map((part) => `${part.count} ${part.what}`);
  return shown.length > 0 ? shown.join(" and ") : null;
}

/** Asks before the first write; `y` applies, and any other answer, the empty one included, ends the run. */
async function confirmApply(count: number, target: Target, terminal: Terminal): Promise<void> {
  const version = target.version === undefined ? "" : ` v${target.version}`;
  const answer = await terminal.ask(
    `Apply ${count} change(s) to "${target.name}" (${target.id})${version}? [y/N] `,
  );
  if (answer.trim() !== "y") {
    throw new Refusal("nothing was changed; only `y` applies");
  }
}

/** `--offline`: only the offline checks, with no `asc`; a finding ends the run in a refusal. */
export function runOffline(script: Pick<Script, "shown" | "offline">): void {
  const findings = script.offline();
  if (findings > 0) {
    throw new Refusal(`${findings} finding(s) in ${script.shown}`);
  }
}

/**
 * Runs `script` in `mode`: the offline checks, then the plan. `--check` ends in a verdict,
 * `--confirm` in the writes, once nothing stops them and the owner has answered `y`.
 */
export async function runFlow(mode: Mode, script: Script, terminal: Terminal): Promise<void> {
  if (mode.confirm && !terminal.isTTY()) {
    throw new Refusal(
      "--confirm changes App Store Connect, so it needs a person at a terminal — run it yourself",
    );
  }
  const findings = script.offline();
  // A red check ends an apply before any read of the store; a plan still shows after it.
  if (mode.confirm && findings > 0) {
    throw new Refusal(`nothing applied: ${findings} finding(s)`);
  }
  const { drift, refusals, target, apply } = script.assess();
  if (mode.check) {
    const red = counted([
      { count: findings, what: "finding(s)" },
      { count: drift, what: script.drift },
      { count: refusals, what: "refusal(s)" },
    ]);
    if (red !== null) {
      throw new Refusal(`${red} in ${script.shown}`);
    }
    return;
  }
  if (!mode.confirm) {
    return;
  }
  // Everything that would stop the apply is found before the first write.
  if (refusals > 0) {
    throw new Refusal(`nothing applied: ${refusals} refusal(s)`);
  }
  if (drift === 0) {
    console.log(`${script.name} — nothing to change.`);
    return;
  }
  await confirmApply(drift, target, terminal);
  apply();
}
