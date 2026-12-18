// Holds the `./store` subpath to what an app imports: every export is there and works without the real
// `asc`. The modules' own tests hold the details; this one reads them through `index.ts` alone.

import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterAll, describe, it, onTestFinished } from "vite-plus/test";
import * as z from "zod/mini";

import {
  ASC_APP_ID,
  keptPrices,
  PRICES as EXAMPLE_PRICES,
  removeTemporary,
  writeEas,
} from "#test/store/example-app.ts";
import { fakeStore } from "#test/store/test-store.ts";
import { exited } from "#test/store/test-tools.ts";

import * as store from "./index.ts";
import {
  appIdOf,
  ASC_VERSION,
  AscError,
  ascWith,
  allowSlowPages,
  DUO_DIR,
  DUO_LANDSCAPE_SIZE,
  DUO_SIZE,
  loadPrices,
  pngProblems,
  pointAt,
  PRICES,
  pricesSchema,
  readEqualized,
  readLadder,
  Refusal,
  repositoryRoot,
  requirePrices,
  runScript,
  sha256Of,
  SHOT_SIZE,
  shownPath,
  spawnAsc,
  toCents,
  UNIVERSAL,
  UNIVERSAL_SIZE,
  writePrices,
} from "./index.ts";
import type { Prices, Size } from "./index.ts";

afterAll(removeTemporary);

describe("the ./store subpath", () => {
  it("exports the readers, the prices file and the shot checks, and nothing of the pricing policy", () => {
    assert.deepEqual(Object.keys(store).toSorted(), [
      "ASC_VERSION",
      "AscError",
      "DUO_DIR",
      "DUO_LANDSCAPE_SIZE",
      "DUO_SIZE",
      "INCOMES",
      "LEVELS",
      "PRICES",
      "RULE",
      "Refusal",
      "SHOT_SIZE",
      "UNIVERSAL",
      "UNIVERSAL_SIZE",
      "allowSlowPages",
      "appIdOf",
      "ascWith",
      "boardDrift",
      "canvasPathOf",
      "derive",
      "differences",
      "economiesOf",
      "economyOf",
      "loadPrices",
      "loadRule",
      "loadsGoogleFonts",
      "loadsStaticFonts",
      "parseCsv",
      "parseManifest",
      "pngProblems",
      "pointAt",
      "previewWidthOf",
      "pricesSchema",
      "readEconomies",
      "readEqualized",
      "readLadder",
      "repositoryRoot",
      "requirePrices",
      "runScript",
      "sha256Of",
      "shotFiles",
      "shownPath",
      "sizeOf",
      "spawnAsc",
      "toCents",
      "valuesOf",
      "writePrices",
    ]);
  });
});

describe("ASC_VERSION, ascWith and AscError", () => {
  it("pins the asc version a runner must report", () => {
    ascWith(() => exited(0, `${ASC_VERSION} (commit: x)\n`)).requirePinned();
    assert.throws(
      () => ascWith(() => exited(0, "5.0.0 (commit: x)\n")).requirePinned(),
      (error: Error) => error instanceof AscError && error.message.includes(ASC_VERSION),
    );
  });
  it("parses a reply through a schema and fails a run on a reply of another shape", () => {
    const schema = z.object({ data: z.string() });
    const asc = ascWith(() => exited(0, '{"data":"x"}'));
    assert.deepEqual(asc.json(["apps", "list"], schema), { data: "x" });
    assert.throws(() => asc.json(["apps", "list"], z.object({ data: z.number() })), AscError);
    assert.throws(() => ascWith(() => exited(1, "", "boom")).json(["apps"], schema), AscError);
  });
});

describe("spawnAsc", () => {
  it("fails with an AscError when asc is not on PATH", () => {
    const path = process.env.PATH;
    process.env.PATH = join(tmpdir(), "no-asc-here");
    onTestFinished(() => {
      process.env.PATH = path;
    });
    assert.throws(() => spawnAsc(["--version"]), AscError);
  });
});

describe("readLadder, pointAt and readEqualized", () => {
  const { asc } = fakeStore({
    manual: {},
    ladders: { POL: ["24.99", "9.99", "4.99"] },
    equalized: { POL: "24.99", DEU: "5.49" },
  });
  it("reads a territory's price points, cheapest first, and finds one by price", () => {
    const ladder = readLadder(asc, { app: ASC_APP_ID }, "POL");
    assert.deepEqual(
      ladder.map(({ price }) => price),
      ["4.99", "9.99", "24.99"],
    );
    assert.equal(pointAt(ladder, "POL", "9.99").cents, 999);
    assert.throws(() => pointAt(ladder, "POL", "1.23"), Refusal);
  });
  it("reads the equalized prices of a point, in cents, by territory", () => {
    const point = pointAt(readLadder(asc, { app: ASC_APP_ID }, "POL"), "POL", "4.99");
    assert.deepEqual(
      [...readEqualized(asc, point)],
      [
        ["POL", 2499],
        ["DEU", 549],
      ],
    );
  });
});

describe("allowSlowPages", () => {
  it("gives a request 120 s unless the caller set a timeout", () => {
    const env: Record<string, string | undefined> = {};
    allowSlowPages(env);
    assert.equal(env.ASC_TIMEOUT, "120s");
    const set = { ASC_TIMEOUT: "30s" };
    allowSlowPages(set);
    assert.equal(set.ASC_TIMEOUT, "30s");
  });
});

describe("appIdOf", () => {
  it("takes --app, else the id eas.json names, else refuses", () => {
    assert.equal(appIdOf("42", "/nowhere"), "42");
    assert.equal(appIdOf(undefined, writeEas(ASC_APP_ID)), ASC_APP_ID);
    assert.throws(() => appIdOf(undefined, "/nowhere"), Refusal);
  });
});

describe("Refusal, runScript and shownPath", () => {
  it("ends a script on a Refusal with code 1 and rethrows any other error", async () => {
    const { error } = console;
    const printed: unknown[][] = [];
    console.error = (...args: unknown[]) => {
      printed.push(args);
    };
    try {
      const refused = await runScript("example", () => Promise.reject(new Refusal("no")));
      assert.equal(refused, 1);
      assert.deepEqual(printed, [["example — no"]]);
      assert.equal(await runScript("example", () => Promise.resolve()), 0);
      await assert.rejects(() => runScript("example", () => Promise.reject(new Error("bug"))), {
        message: "bug",
      });
    } finally {
      console.error = error;
    }
  });
  it("shows a path inside the repo relative to it", () => {
    assert.equal(shownPath("/repo", "/repo/store/prices.json"), "store/prices.json");
  });
});

describe("repositoryRoot", () => {
  it("refuses a directory that is in no git repository", () => {
    const dir = mkdtempSync(join(tmpdir(), "no-repo-"));
    onTestFinished(() => rmSync(dir, { recursive: true, force: true }));
    writeFileSync(join(dir, "file"), "");
    assert.throws(() => repositoryRoot(dir), Refusal);
  });
});

describe("the prices file", () => {
  it("names the file, reads it, requires it and writes it back in order", () => {
    assert.equal(PRICES, "store/pricing/prices.json");
    const path = keptPrices();
    const prices: Prices = pricesSchema.parse(EXAMPLE_PRICES);
    assert.deepEqual(loadPrices(path, "/nowhere"), { prices });
    assert.deepEqual(requirePrices(path, "/nowhere"), prices);
    writePrices(path, { ...prices, territories: { POL: "19.99", IND: "149.00" } });
    assert.deepEqual(requirePrices(path, "/nowhere"), prices);
    assert.throws(() => requirePrices(`${path}.gone`, "/nowhere"), Refusal);
  });
  it("turns a decimal price into whole cents", () => {
    assert.equal(toCents("19.99"), 1999);
  });
});

describe("the shot checks", () => {
  it("gives each set its size, folder and file name", () => {
    const sizes: Size[] = [SHOT_SIZE, DUO_SIZE, DUO_LANDSCAPE_SIZE, UNIVERSAL_SIZE];
    assert.deepEqual(
      sizes.map(({ width, height }) => `${width} × ${height}`),
      ["1320 × 2868", "2007 × 2853", "2853 × 2007", "5244 × 2950"],
    );
    assert.equal(DUO_DIR, "duo");
    assert.equal(UNIVERSAL, "universal.png");
  });
  it("names a file that is not a PNG and hashes bytes", () => {
    assert.deepEqual(pngProblems(new TextEncoder().encode("not a PNG, but long enough to read")), [
      "not a PNG",
    ]);
    assert.equal(
      sha256Of(new Uint8Array()),
      "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
    );
  });
});
