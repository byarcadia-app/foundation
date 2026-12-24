import type { Run } from "./process.ts";

/** A pnpm command the new app runs once, as the dev types it. */
export type Step = { args: string[] };

export const install: Step = { args: ["install"] };

/**
 * The Expo modules PostHog reads the device through, as the `byarcadia-app-analytics` skill lists
 * them. `expo install` takes each at the version of the app's SDK, so none is kept here.
 */
export const analyticsModules: Step = {
  args: ["expo", "install", "expo-application", "expo-device", "expo-file-system"],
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
    ...(analytics ? [analyticsModules] : []),
    format,
    licences,
    skillsSync,
    mcpSetup,
  ];
}

/**
 * Runs each step in the app at `app`, and returns the commands the dev still has to run: a failed
 * one, every one after a failed install, and the licence list after failed `analyticsModules`.
 */
export function setUp(app: string, steps: Step[], run: Run): string[] {
  const left: string[] = [];
  let installFailed = false;
  let modulesFailed = false;
  for (const step of steps) {
    // A list written before the modules are in would be stale once they are.
    const waits = installFailed || (step === licences && modulesFailed);
    if (waits || !run("pnpm", step.args, app)) {
      left.push(command(step));
      installFailed ||= step === install;
      modulesFailed ||= step === analyticsModules;
    }
  }
  return left;
}

function command({ args }: Step): string {
  return `pnpm ${args.join(" ")}`;
}
