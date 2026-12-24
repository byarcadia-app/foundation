import { expect, test } from "vite-plus/test";

import type { Run } from "./process.ts";
import { setUp, setupSteps } from "./setup.ts";

/** A `Run` that fails each command holding `failing`, and records what ran. */
function fake(failing?: string): { run: Run; ran: string[] } {
  const ran: string[] = [];
  return {
    ran,
    run: (command, args, cwd) => {
      ran.push(`${cwd}: ${command} ${args.join(" ")}`);
      return failing === undefined || !args.includes(failing);
    },
  };
}

test("installs, formats, syncs the skills and registers the MCP servers, in the app", () => {
  const { run, ran } = fake();

  expect(setUp("/app", setupSteps, run)).toEqual([]);
  expect(ran).toEqual([
    "/app: pnpm install",
    "/app: pnpm run format:fix",
    "/app: pnpm exec bascripts skills sync",
    "/app: pnpm exec bascripts mcp setup",
  ]);
});

test("goes on past a failed step, and names it to run again", () => {
  const { run, ran } = fake("skills");

  expect(setUp("/app", setupSteps, run)).toEqual(["pnpm exec bascripts skills sync"]);
  expect(ran).toContain("/app: pnpm exec bascripts mcp setup");
});

test("after a failed install runs nothing, and names every step to run", () => {
  const { run, ran } = fake("install");

  expect(setUp("/app", setupSteps, run)).toEqual([
    "pnpm install",
    "pnpm run format:fix",
    "pnpm exec bascripts skills sync",
    "pnpm exec bascripts mcp setup",
  ]);
  expect(ran).toEqual(["/app: pnpm install"]);
});
