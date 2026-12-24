import type { Run } from "./process.ts";

/** A pnpm command the new app runs once, as the dev types it. */
export type Step = { args: string[] };

export const install: Step = { args: ["install"] };

/** A longer name than the Starter's can push a line past the print width. */
export const format: Step = { args: ["run", "format:fix"] };

export const skillsSync: Step = { args: ["exec", "bascripts", "skills", "sync"] };

export const mcpSetup: Step = { args: ["exec", "bascripts", "mcp", "setup"] };

/** What `pnpm new-app` runs in the app, in order. */
export const setupSteps: Step[] = [install, format, skillsSync, mcpSetup];

/**
 * Runs each step in the app at `app`, and returns the commands the dev still has to run: a failed
 * one, or every one after a failed install, since each needs what it installs.
 */
export function setUp(app: string, steps: Step[], run: Run): string[] {
  const left: string[] = [];
  let installFailed = false;
  for (const step of steps) {
    if (installFailed || !run("pnpm", step.args, app)) {
      left.push(command(step));
      installFailed ||= step === install;
    }
  }
  return left;
}

function command({ args }: Step): string {
  return `pnpm ${args.join(" ")}`;
}
