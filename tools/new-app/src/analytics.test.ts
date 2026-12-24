import { execFileSync } from "node:child_process";
import { join } from "node:path";

import { expect, test } from "vite-plus/test";

import { directory, read, starterRepository } from "#test/fixture.ts";

import { newApp } from "./new-app.ts";

/** Makes an app from this checkout's Starter, with or without analytics. */
function appOf(analytics: boolean): string {
  const app = join(directory(), "daylight-arc");
  newApp(starterRepository(), { path: app, analytics });
  return app;
}

/** The app's files that say anything of analytics or PostHog. */
function filesOfAnalytics(app: string): string {
  return execFileSync("git", ["grep", "--untracked", "-liIE", "analytics|posthog"], {
    cwd: app,
    encoding: "utf8",
  });
}

test("without the option the app holds nothing of analytics", () => {
  const app = appOf(false);

  // `git grep` exits 1 when no file matches.
  expect(() => filesOfAnalytics(app)).toThrow("Command failed");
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
