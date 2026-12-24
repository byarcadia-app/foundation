// Holds `bascripts store <command>` to a Consumer App in a git repository of its own: the root is the
// git top level of the directory it runs in, and `store/` and `eas.json` are read from there.

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, readFileSync, realpathSync } from "node:fs";
import { join } from "node:path";

import { afterEach, describe, it } from "vite-plus/test";

import { app as fixtureApp, fakeCli, run as runBin } from "#test/fixture.ts";
import {
  ASC_APP_ID,
  keptListing,
  keptPrices,
  removeTemporary,
  temporaryDirectory,
  write,
  writeEas,
} from "#test/store/example-app.ts";
import { fakeStore } from "#test/store/test-store.ts";
import { fakeAsc, typing } from "#test/store/test-tools.ts";

import { isStoreCommand, runStoreCommand } from "./cli.ts";

afterEach(removeTemporary);

const ladders = { USA: ["3.99", "4.99"], POL: ["19.99", "24.99"], IND: ["149.0", "199.0"] };

/** A Consumer App: a git repository whose `eas.json` names Example and whose `store/pricing` is Example's. */
function consumerApp(): string {
  const root = realpathSync(writeEas());
  spawnSync("git", ["init", "-q"], { cwd: root });
  write(join(root, "store", "pricing", "prices.json"), readFileSync(keptPrices(), "utf8"));
  write(join(root, "src", "app", "index.tsx"), "");
  return root;
}

/** A fake `asc` on the PATH that answers `--version` with `version` and calls nothing else. */
function fakeAscBinary(version: string): { root: string; path: string } {
  const root = fixtureApp();
  fakeCli(
    root,
    "fake-bin/asc",
    `console.log(${JSON.stringify(`${version} (commit: x, date: y)`)});`,
  );
  return { root, path: join(root, "fake-bin") };
}

describe("isStoreCommand", () => {
  it("names the seven commands and nothing else", () => {
    assert.deepEqual(
      [
        "listing",
        "shots",
        "pricing",
        "price-levels",
        "discounts",
        "shots-export",
        "status",
        "export",
        "toString",
        undefined,
      ].map(isStoreCommand),
      [true, true, true, true, true, true, true, false, false, false],
    );
  });
});

describe("runStoreCommand", () => {
  it("reads store/pricing/prices.json and eas.json at the git top level, from a directory below it", async () => {
    const root = consumerApp();
    const store = fakeStore({ manual: { USA: "4.99", POL: "19.99", IND: "149.0" }, ladders });
    const { asc, calls } = store;
    const status = await runStoreCommand(["pricing", "--check"], join(root, "src", "app"), {
      asc,
      terminal: typing(),
    });
    assert.equal(status, 0);
    assert.ok(calls.some((call) => call.includes(ASC_APP_ID)));
  });
  it("reads store/listing at the git top level", async () => {
    const root = consumerApp();
    cpSync(keptListing(), join(root, "store", "listing"), { recursive: true });
    const { asc, calls } = fakeAsc(() => undefined);
    const status = await runStoreCommand(["listing", "--stats"], join(root, "src"), {
      asc,
      terminal: typing(),
    });
    assert.equal(status, 0);
    assert.deepEqual(calls, []);
  });
  it("refuses a directory in no git repository, exit 1", async () => {
    const { asc } = fakeAsc(() => undefined);
    const status = await runStoreCommand(["shots"], temporaryDirectory(), {
      asc,
      terminal: typing(),
    });
    assert.equal(status, 1);
  });
});

describe("bascripts store", () => {
  it("prints the stats of the Listing in store/listing of the app it runs in", () => {
    const root = consumerApp();
    cpSync(keptListing(), join(root, "store", "listing"), { recursive: true });
    const { status, stdout } = runBin(join(root, "src"), ["store", "listing", "--stats"]);
    assert.equal(status, 0);
    assert.match(stdout, /## Limits used — version 1\.0\.0/);
  });
  it("refuses an asc that is not the pinned version, exit 1", () => {
    const root = consumerApp();
    const fake = fakeAscBinary("5.0.0");
    const { status, stderr } = runBin(root, ["store", "pricing", "--check"], { path: fake.path });
    assert.equal(status, 1);
    assert.match(stderr, /store pricing — asc 5\.0\.0 found, this script is pinned to 5\.14\.1/);
  });
  it("exits 1 on a flag it does not know, naming the usage", () => {
    const root = consumerApp();
    const { status, stderr } = runBin(root, ["store", "pricing", "--apply"]);
    assert.equal(status, 1);
    assert.match(stderr, /usage: bascripts store pricing \[--check \| --confirm \| --offline\]/);
  });
  it("exits 1 on a directory in no git repository", () => {
    const { status, stderr } = runBin(temporaryDirectory(), ["store", "pricing"]);
    assert.equal(status, 1);
    assert.match(stderr, /store pricing — .* is in no git repository/);
  });
});
