import { expect, test } from "vite-plus/test";

import { commit, directory, git, repository, write } from "#test/fixture.ts";

import { changesApp, gate, unitsOfApp } from "./check.ts";
import type { Run } from "./process.ts";

test("the app is made of what the Starter installs, the agent skills and their workspace units", () => {
  const units = unitsOfApp(repository(), "HEAD").map(({ dir }) => dir);

  expect(units.toSorted()).toEqual([
    "packages/agent-skills",
    "packages/ui",
    "tools/scripts",
    "tools/tool-shared",
  ]);
});

test.each([
  ["starter/src/app/index.tsx", true],
  ["packages/ui/src/index.ts", true],
  ["tools/tool-shared/src/command.ts", true],
  ["pnpm-workspace.yaml", true],
  [".github/workflows/new-app.yaml", true],
  ["packages/payments/src/index.ts", false],
  ["packages/ui-kit/index.ts", false],
  ["docs/adr/0001-x.md", false],
])("a change of %s asks for the app: %s", (file, expected) => {
  const root = repository();
  git(root, ["switch", "--quiet", "--create", "change"]);
  write(root, file, "{}\n");
  commit(root, "2026-02-01T00:00:00Z");

  expect(changesApp(root, "main")).toBe(expected);
});

/** The commands `gate` runs in `app`. */
function commandsOf(app: string): string[] {
  const ran: string[] = [];
  const run: Run = (command, args) => {
    ran.push(`${command} ${args.join(" ")}`);
    return true;
  };
  gate(app, run);
  return ran;
}

test("runs the Gate the app's agentic config declares", () => {
  const app = directory();
  write(app, ".ai/agentic.config.json", "{}\n");

  expect(commandsOf(app)).toEqual(["pnpm exec dw-sdlc gate"]);
});

test("runs the Starter's scripts and the peers check while the app declares no Gate", () => {
  expect(commandsOf(directory())).toEqual([
    "pnpm run generate:types",
    "pnpm run format",
    "pnpm run lint",
    "pnpm run typecheck",
    "pnpm run test",
    "pnpm peers check",
  ]);
});
