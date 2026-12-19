// @vitest-environment node
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { afterAll, beforeAll, describe, expect, it } from "vite-plus/test";

import type * as Entry from "./index.ts";

/** The Package's directory, which `vp pack` builds from. */
const packageDir = fileURLToPath(new URL("../", import.meta.url));

let app: string;
let entry: typeof Entry;

/**
 * Installs the built Package in an app with neither `react` nor `react-native`, and no stand-in
 * for either. Under `node_modules`, vitest leaves the entry to Node, as in a Consumer App's tests.
 */
beforeAll(async () => {
  app = realpathSync(mkdtempSync(join(tmpdir(), "dates-node-")));
  const installed = join(app, "node_modules", "@byarcadia-app", "dates");
  mkdirSync(installed, { recursive: true });
  cpSync(join(packageDir, "package.json"), join(installed, "package.json"));

  // The Gate tests before it builds, so the test packs an entry of its own, outside `dist`.
  const outDir = join(installed, "dist");
  execFileSync(
    "pnpm",
    ["exec", "vp", "pack", "--out-dir", outDir, "--no-exports", "--no-publint", "--no-dts"],
    { cwd: packageDir, stdio: "pipe" },
  );

  entry = await import(pathToFileURL(join(outDir, "index.js")).href);
}, 60_000);

afterAll(() => {
  rmSync(app, { recursive: true, force: true });
});

describe("the built entry in Node, without react-native", () => {
  it("loads and runs the pure date functions", () => {
    const day = new Date(2026, 10, 5, 23, 59);

    expect(entry.daySegment(day)).toBe("2026-11-05");
    expect(entry.isSameDay(day, new Date(2026, 10, 5, 0, 1))).toBe(true);
    expect(entry.durationLabel("en", 2520, "shortTrimmed")).toBe("42m");
  });

  it("leaves useNow to the react entry", () => {
    expect(entry).not.toHaveProperty("useNow");
  });
});
