// @vitest-environment node
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vite-plus/test";

import type * as Entry from "#src/index.ts";
import { createFakePostHog, SDK_STAMP } from "#test/fake-posthog.ts";
import type { FakePostHog } from "#test/fake-posthog.ts";

/** The Package's directory, which `vp pack` builds from. */
const packageDir = fileURLToPath(new URL("../../", import.meta.url));

let app: string;
let createAnalytics: typeof Entry.createAnalytics;

/**
 * Installs the built Package in an app that has `react` and `zod` and neither `posthog-react-native`
 * nor `react-native`. Under `node_modules`, vitest leaves the entry to Node, as in a Consumer App.
 */
beforeAll(async () => {
  app = realpathSync(mkdtempSync(join(tmpdir(), "analytics-node-")));
  const modules = join(app, "node_modules");
  const installed = join(modules, "@byarcadia-app", "analytics");
  mkdirSync(installed, { recursive: true });
  cpSync(join(packageDir, "package.json"), join(installed, "package.json"));
  for (const peer of ["react", "zod"]) {
    symlinkSync(realpathSync(join(packageDir, "node_modules", peer)), join(modules, peer), "dir");
  }

  // The Gate tests before it builds, so the test packs an entry of its own, outside `dist`.
  const outDir = join(installed, "dist");
  execFileSync(
    "pnpm",
    ["exec", "vp", "pack", "--out-dir", outDir, "--no-exports", "--no-publint", "--no-dts"],
    { cwd: packageDir, stdio: "pipe" },
  );

  const entry: typeof Entry = await import(pathToFileURL(join(outDir, "index.js")).href);
  ({ createAnalytics } = entry);
}, 60_000);

afterAll(() => {
  rmSync(app, { recursive: true, force: true });
});

beforeEach(() => {
  // Node has no `__DEV__`; the setup file stubs it for the other tests.
  vi.unstubAllGlobals();
});

/** A Consumer App's registry over a fake client, started, as the README's Testing section shows. */
function startedOverFake() {
  const clients: FakePostHog[] = [];
  const analytics = createAnalytics({
    events: { post_saved: { surface: { kind: "oneOf", values: ["onboarding", "composer"] } } },
    personProperties: {},
    environment: "test",
    storage: { read: () => true, write: () => undefined },
    createClient: (options) => {
      const client = createFakePostHog(options);
      clients.push(client);
      return client;
    },
  });
  analytics.startAnalytics();

  const [client] = clients;
  if (!client) {
    throw new Error("createAnalytics built no client");
  }
  return { ...analytics, client };
}

describe("the built entry in Node, without react-native", () => {
  it("tracks a registry event through a fake client", () => {
    expect(globalThis).not.toHaveProperty("__DEV__");
    const { track, client } = startedOverFake();

    track("post_saved", { surface: "composer" });

    expect(client.sent).toEqual([
      {
        event: "post_saved",
        properties: { ...SDK_STAMP, surface: "composer", environment: "test" },
      },
    ]);
  });

  it("runs the allowlist on what the client captures", () => {
    const { client } = startedOverFake();

    client.capture("post_published");
    client.capture("post_saved", { surface: "widget", title: "Dear diary" });

    expect(client.sent).toEqual([
      { event: "post_saved", properties: { ...SDK_STAMP, environment: "test" } },
    ]);
  });

  it("resets the client, keeping the install's build, its version and the person", async () => {
    const { resetAnalytics, client } = startedOverFake();

    await resetAnalytics();

    expect(client.calls).toEqual([
      "flush",
      "reset installed_app_build installed_app_version props",
    ]);
  });
});
