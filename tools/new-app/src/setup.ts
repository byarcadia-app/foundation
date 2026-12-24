import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { parseManifest } from "@byarcadia-app/tool-shared/units";

import type { Run } from "./process.ts";
import { manifestSchema } from "./sources.ts";

/**
 * A pnpm command the new app runs once, as the dev types it. Some read their arguments in the app,
 * and take no `app` while there is nothing to read there.
 */
export type Step = { args: string[] | ((app?: string) => string[]) };

export const install: Step = { args: ["install"] };

/** The Expo modules PostHog reads the device through, as the `byarcadia-app-analytics` skill lists. */
const postHogModules = ["expo-application", "expo-device", "expo-file-system"];

/** `expo install` takes each at the version of the app's SDK, so none is kept here. */
export const analyticsModules: Step = { args: ["expo", "install", ...postHogModules] };

/** The version `app` has `name` installed at, or what the dev reads there and fills in. */
function installedVersion(app: string | undefined, name: string): string {
  const file = app === undefined ? undefined : join(app, "node_modules", name, "package.json");
  const installed =
    file !== undefined && existsSync(file)
      ? parseManifest(manifestSchema, file, readFileSync(file, "utf8")).version
      : undefined;
  return installed ?? "INSTALLED_VERSION";
}

/**
 * `expo install` leaves a `~` range, and an app pins every dependency exactly (ADR 0004). Adding
 * each again at the version it picked writes that version, to `package.json` and the lockfile.
 */
export const analyticsPins: Step = {
  args: (app) => [
    "add",
    "--save-exact",
    ...postHogModules.map((name) => `${name}@${installedVersion(app, name)}`),
  ],
};

/** A longer name than the Starter's can push a line past the print width. */
export const format: Step = { args: ["run", "format:fix"] };

/** The Gate holds the licence list to `node_modules`, so each app writes its own. */
export const licences: Step = { args: ["run", "acknowledgements"] };

/** Syncs the skills and links them for Claude Code. */
export const skillsSync: Step = { args: ["run", "skills:sync"] };

export const mcpSetup: Step = { args: ["run", "mcp:setup"] };

/** What `pnpm new-app` runs in the app, in order. */
export function setupSteps({ analytics }: { analytics: boolean }): Step[] {
  return [
    install,
    ...(analytics ? [analyticsModules, analyticsPins] : []),
    format,
    licences,
    skillsSync,
    mcpSetup,
  ];
}

/**
 * Runs each step in the app at `app`, and returns the commands the dev still has to run: a failed
 * one, every one after a failed install, and after failed `analyticsModules` their pins and the
 * licence list.
 */
export function setUp(app: string, steps: Step[], run: Run): string[] {
  const left: string[] = [];
  let installFailed = false;
  let modulesFailed = false;
  for (const step of steps) {
    // A pin needs the module's version, and a list written before the modules are in would be stale.
    const waits = installFailed || (modulesFailed && (step === analyticsPins || step === licences));
    // Before the modules are in, a version found there is another package's dependency.
    const args = Array.isArray(step.args) ? step.args : step.args(waits ? undefined : app);
    if (waits || !run("pnpm", args, app)) {
      left.push(`pnpm ${args.join(" ")}`);
      installFailed ||= step === install;
      modulesFailed ||= step === analyticsModules;
    }
  }
  return left;
}
