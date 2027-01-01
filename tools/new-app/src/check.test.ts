import { expect, test } from "vite-plus/test";

import { commit, git, repository, write } from "#test/fixture.ts";

import { changesApp, unitsOfApp } from "./check.ts";

test("the app is made of what the Starter installs and the workspace units those list", () => {
  const units = unitsOfApp(repository(), "HEAD", {}).map(({ dir }) => dir);

  expect(units.toSorted()).toEqual([
    "packages/agent-skills",
    "packages/ui",
    "tools/scripts",
    "tools/tool-shared",
  ]);
});

test("an app with analytics is made of the analytics Package too", () => {
  const units = unitsOfApp(repository(), "HEAD", { analytics: true }).map(({ dir }) => dir);

  expect(units).toContain("packages/analytics");
  expect(units).not.toContain("packages/payments");
});

test("an app that sells is made of the payments Package too", () => {
  const units = unitsOfApp(repository(), "HEAD", { payments: "lifetime" }).map(({ dir }) => dir);

  expect(units).toContain("packages/payments");
  expect(units).not.toContain("packages/analytics");
});

test("an app with a copy in iCloud is made of the backup Package too", () => {
  const units = unitsOfApp(repository(), "HEAD", { backup: true }).map(({ dir }) => dir);

  expect(units).toContain("packages/backup");
  expect(units).not.toContain("packages/analytics");
});

test.each([
  ["starter/src/app/index.tsx", true],
  ["packages/ui/src/index.ts", true],
  ["tools/tool-shared/src/command.ts", true],
  ["packages/analytics/src/index.ts", true],
  ["pnpm-workspace.yaml", true],
  [".github/workflows/new-app.yaml", true],
  ["packages/payments/src/index.ts", true],
  ["packages/backup/src/index.ts", true],
  ["packages/search/src/index.ts", false],
  ["packages/ui-kit/index.ts", false],
  ["docs/adr/0001-x.md", false],
])("a change of %s asks for the app: %s", (file, expected) => {
  const root = repository();
  git(root, ["switch", "--quiet", "--create", "change"]);
  write(root, file, "{}\n");
  commit(root, "2026-02-01T00:00:00Z");

  expect(changesApp(root, "main")).toBe(expected);
});
