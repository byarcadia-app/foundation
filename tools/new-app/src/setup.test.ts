import { expect, test } from "vite-plus/test";

import { directory, json, write } from "#test/fixture.ts";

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

test("installs, formats, lists the licences, syncs the skills and registers the MCP servers", () => {
  const { run, ran } = fake();

  expect(setUp("/app", setupSteps({ analytics: false }), run)).toEqual([]);
  expect(ran).toEqual([
    "/app: pnpm install",
    "/app: pnpm run format:fix",
    "/app: pnpm run acknowledgements",
    "/app: pnpm run skills:sync",
    "/app: pnpm run mcp:setup",
  ]);
});

test("goes on past a failed step, and names it to run again", () => {
  const { run, ran } = fake("skills:sync");

  expect(setUp("/app", setupSteps({ analytics: false }), run)).toEqual(["pnpm run skills:sync"]);
  expect(ran).toContain("/app: pnpm run mcp:setup");
});

test("after a failed install runs nothing, and names every step to run", () => {
  const { run, ran } = fake("install");

  expect(setUp("/app", setupSteps({ analytics: false }), run)).toEqual([
    "pnpm install",
    "pnpm run format:fix",
    "pnpm run acknowledgements",
    "pnpm run skills:sync",
    "pnpm run mcp:setup",
  ]);
  expect(ran).toEqual(["/app: pnpm install"]);
});

test("with analytics, adds PostHog's Expo modules at the SDK's versions before it formats", () => {
  const { run, ran } = fake();

  expect(setUp("/app", setupSteps({ analytics: true }), run)).toEqual([]);
  expect(ran.slice(0, 4)).toEqual([
    "/app: pnpm install",
    "/app: pnpm expo install expo-application expo-device expo-file-system",
    expect.stringContaining("/app: pnpm add --save-exact"),
    "/app: pnpm run format:fix",
  ]);
});

test("leaves the pins and the licence list to run again when PostHog's modules fail to install", () => {
  const { run, ran } = fake("expo");
  const app = directory();
  // `expo` depends on it, so the app has it before `expo install` adds it.
  write(
    app,
    "node_modules/expo-file-system/package.json",
    json({ name: "expo-file-system", version: "58.0.14" }),
  );

  expect(setUp(app, setupSteps({ analytics: true }), run)).toEqual([
    "pnpm expo install expo-application expo-device expo-file-system",
    "pnpm add --save-exact expo-application@INSTALLED_VERSION expo-device@INSTALLED_VERSION expo-file-system@INSTALLED_VERSION",
    "pnpm run acknowledgements",
  ]);
  expect(ran.join("\n")).not.toContain("pnpm run acknowledgements");
  expect(ran.join("\n")).not.toContain("pnpm add");
});

test("with analytics, pins each of PostHog's modules at the version expo install picked", () => {
  const app = directory();
  const ran: string[] = [];
  const run: Run = (command, args) => {
    ran.push(`${command} ${args.join(" ")}`);
    // What `expo install` leaves behind: a version of each module in the app's `node_modules`.
    if (args[0] === "expo") {
      for (const [name, version] of [
        ["expo-application", "58.1.2"],
        ["expo-device", "58.0.7"],
        ["expo-file-system", "58.0.14"],
      ] as const) {
        write(app, `node_modules/${name}/package.json`, json({ name, version }));
      }
    }
    return true;
  };

  expect(setUp(app, setupSteps({ analytics: true }), run)).toEqual([]);
  expect(ran[2]).toBe(
    "pnpm add --save-exact expo-application@58.1.2 expo-device@58.0.7 expo-file-system@58.0.14",
  );
});
