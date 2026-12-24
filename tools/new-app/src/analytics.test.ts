import { spawnSync } from "node:child_process";
import { existsSync, rmSync } from "node:fs";
import { join } from "node:path";

import { expect, test } from "vite-plus/test";

import { commit, directory, git, read, starterRepository, write } from "#test/fixture.ts";

import { newApp } from "./new-app.ts";

/** Makes an app from this checkout's Starter, with or without analytics. */
function appOf(analytics: boolean): string {
  const app = join(directory(), "daylight-arc");
  newApp(starterRepository(), { path: app, analytics });
  return app;
}

/** A release of `root` with what has changed since its last one. */
function release(root: string): void {
  commit(root, "2026-02-01T00:00:00Z");
  git(root, ["tag", "@byarcadia-app/ui@0.25.0"]);
}

test("without the option the app holds nothing of analytics", () => {
  const app = appOf(false);

  const grep = spawnSync("git", ["grep", "--untracked", "-liIE", "analytics|posthog"], {
    cwd: app,
    encoding: "utf8",
  });
  // `git grep` exits 1 when no file matches, and higher when it cannot search.
  expect({ status: grep.status, files: grep.stdout }).toEqual({ status: 1, files: "" });
});

test("with it, the app depends on the Package and PostHog", () => {
  const app = appOf(true);

  expect(read(app, "package.json")).toMatch(/"@byarcadia-app\/analytics": "\d+\.\d+\.\d+"/);
  expect(read(app, "package.json")).toMatch(/"posthog-react-native": "\d+\.\d+\.\d+"/);
  expect(read(app, "pnpm-workspace.yaml")).toContain(
    '  "@byarcadia-app/analytics":\n    skills: false\n',
  );
});

test("with it, the app declares its events, and the switch is stored", () => {
  const app = appOf(true);

  expect(read(app, "src/infra/analytics/registry.ts")).toContain("export const events");
  expect(read(app, "src/infra/analytics/index.ts")).toContain("createAnalytics({");
  expect(read(app, "src/infra/storage/index.ts")).toContain(
    'key: "@daylight-arc/analytics-enabled"',
  );
});

test("with it, the root layout starts analytics and tracks each screen", () => {
  const layout = read(appOf(true), "src/app/_layout.tsx");

  expect(layout).toContain('from "@/infra/analytics";');
  expect(layout).toContain("\nstartAnalytics();\n");
  expect(layout).toContain("useScreenTracking(useSegments());");
});

test("with it, the key has its place in the env, empty", () => {
  const app = appOf(true);

  expect(read(app, ".env.example")).toContain("\nEXPO_PUBLIC_POSTHOG_API_KEY=\n");
  expect(read(app, "src/config/env.ts")).toContain("process.env.EXPO_PUBLIC_POSTHOG_API_KEY");
});

test("with it, the app's catalogue and lint know the new folder", () => {
  const app = appOf(true);

  expect(read(app, ".ai/primitives.json")).toContain('"code": ["src/infra/analytics"]');
  expect(read(app, "oxlint.config.mts")).toContain(
    '"posthog-react-native": "src/infra/analytics/"',
  );
});

test("takes the option as the release holds it, not as the checkout does", () => {
  const root = starterRepository();
  write(
    root,
    "tools/new-app/template/analytics/src/infra/analytics/registry.ts.template",
    "later\n",
  );
  commit(root, "2026-02-01T00:00:00Z");
  const app = join(directory(), "daylight-arc");

  newApp(root, { path: app, analytics: true });

  expect(read(app, "src/infra/analytics/registry.ts")).toContain("export const events");
});

test("a release that holds no analytics option is named, and writes nothing", () => {
  const root = starterRepository();
  rmSync(join(root, "tools/new-app/template"), { recursive: true });
  release(root);
  const app = join(directory(), "daylight-arc");

  expect(() => {
    newApp(root, { path: app, analytics: true });
  }).toThrow(/@byarcadia-app\/ui@0\.25\.0 \(.*\), holds no analytics option/);
  expect(existsSync(app)).toBe(false);
});

test("a Starter that lost a line analytics goes in at is named, and writes nothing", () => {
  const root = starterRepository();
  write(root, "starter/src/app/_layout.tsx", "export default function RootLayout() {}\n");
  release(root);
  const app = join(directory(), "daylight-arc");

  expect(() => {
    newApp(root, { path: app, analytics: true });
  }).toThrow("src/app/_layout.tsx of the new app does not hold");
  expect(existsSync(app)).toBe(false);
});
