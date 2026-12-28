import { existsSync, rmSync } from "node:fs";
import { join } from "node:path";

import { expect, test } from "vite-plus/test";

import {
  appWith,
  commit,
  directory,
  filesWith,
  git,
  read,
  starterRepository,
} from "#test/fixture.ts";

import { newApp } from "./new-app.ts";

const folder = "src/infra/widgets";

// The third-party skills, whose examples draw widgets, are no part of the options.
const ownFiles = [".", ":(exclude).agents"];

const forms = [
  { widgets: true },
  { liveActivity: true },
  { widgets: true, liveActivity: true },
  { widgets: true, liveActivity: true, analytics: true, payments: "lifetime" },
];

test.each([{}, { analytics: true, payments: "lifetime" }])(
  "without the options the app holds no trace of a widget or a Live Activity, with %j",
  (options) => {
    expect(filesWith(appWith(options), "widget|live.?activit|@expo/ui", ownFiles)).toEqual([]);
  },
);

test.each(forms)("with %j, the app has one target, whose ids follow the variant", (options) => {
  const app = appWith(options);
  const config = read(app, "app.config.ts");

  expect(config.match(/"expo-widgets"/g)).toHaveLength(1);
  expect(config).toMatch(/bundleIdentifier: `\$\{bundleIdentifier\}\.ExpoWidgetsTarget`/);
  expect(config).toMatch(/groupIdentifier: `group\.\$\{bundleIdentifier\}`/);
  expect(read(app, "package.json")).toMatch(/"expo-widgets": "\d+\.\d+\.\d+"/);
  expect(read(app, "package.json")).toMatch(/"@expo\/ui": "\d+\.\d+\.\d+"/);
});

test.each(forms)("with %j, the app's docs, catalogue, lint and Dependabot know it", (options) => {
  const app = appWith(options);

  expect(read(app, "AGENTS.md")).toContain("`docs/agents/widgets.md`");
  expect(read(app, ".ai/primitives.json")).toContain(`"code": ["${folder}"]`);
  expect(read(app, "oxlint.config.mts")).toContain(`"expo-widgets": "${folder}/"`);
  expect(read(app, ".github/dependabot.yml")).toContain('- dependency-name: "expo-widgets"\n');
  expect(read(app, ".github/dependabot.yml")).toContain('- dependency-name: "expo-router"\n');
});

test("with --widgets, the app registers a widget, draws it and writes its value", () => {
  const app = appWith({ widgets: true });
  const config = read(app, "app.config.ts");
  const [, layout = ""] = /initialLayout: "\.\/(.+)"/.exec(config) ?? [];

  expect(config).toContain('name: "ExampleWidget"');
  expect(read(app, layout)).toMatch(/createWidget<\w+>\("ExampleWidget"/);
  expect(read(app, "src/app/_layout.tsx")).toContain("\nwriteWidget();\n");
  for (const locale of ["en", "de", "pl"]) {
    expect(JSON.parse(read(app, `src/localization/${locale}/translation.json`))).toHaveProperty(
      "widget.example",
    );
  }
});

test("with --widgets alone, the app holds no code of a Live Activity", () => {
  const app = appWith({ widgets: true });

  expect(filesWith(app, "live.?activit", ["src", "app.config.ts"])).toEqual([]);
});

test("with --live-activity, the app has its start, update, end and button tap", () => {
  const index = read(appWith({ liveActivity: true }), `${folder}/index.ts`);

  expect(index).toContain("startLiveActivity");
  expect(index).toContain("updateLiveActivity");
  expect(index).toContain("endLiveActivity");
  expect(index).toContain("onLiveActivityStop");
});

test("with --live-activity alone, the app registers and writes no widget", () => {
  const app = appWith({ liveActivity: true });

  expect(filesWith(app, "createWidget|writeWidget|ExampleWidget", ["src"])).toEqual([]);
  expect(read(app, "app.config.ts")).not.toContain("widgets:");
});

test.each([
  { flag: "widgets", options: { widgets: true } },
  { flag: "live-activity", options: { liveActivity: true } },
])("a release that holds no $flag option is named, and writes nothing", ({ flag, options }) => {
  const root = starterRepository();
  rmSync(join(root, "tools/new-app/template", flag), { recursive: true });
  commit(root, "2026-02-01T00:00:00Z");
  git(root, ["tag", "@byarcadia-app/ui@0.25.0"]);
  const app = join(directory(), "daylight-arc");

  expect(() => {
    newApp(root, { path: app, ...options });
  }).toThrow(`holds no ${flag} option. Nothing is written: --${flag} works once`);
  expect(existsSync(app)).toBe(false);
});
