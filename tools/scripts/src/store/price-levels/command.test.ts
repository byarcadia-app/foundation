// Holds the derivation of `store price-levels` to Example's prices and economies typed by hand.

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { afterEach, describe, it } from "vite-plus/test";

import { toCents } from "#src/store/pricing/prices.ts";
import { Refusal } from "#src/store/script.ts";
import {
  ASC_APP_ID,
  keptPrices,
  PRICES,
  removeTemporary,
  temporaryDirectory,
  write,
} from "#test/store/example-app.ts";
import { fakeStore } from "#test/store/test-store.ts";
import { inProcess } from "#test/store/test-tools.ts";

import { main } from "./command.ts";
import { defaultRule } from "./default-rule.ts";
import { derive, differences } from "./derive.ts";
import type { Economy } from "./rule.ts";

const economies: Record<string, Economy> = {
  POL: { level: 0.5, highIncome: true },
  IND: { level: 0.25, highIncome: false },
  BRA: { level: 0.6, highIncome: false },
  DEU: { level: 0.9, highIncome: true },
  USA: { level: 1, highIncome: true },
};
const equalized = new Map([
  ["USA", 499],
  ["POL", 2499],
  ["IND", 49_900],
  ["BRA", 2990],
  ["DEU", 499],
  ["TWN", 15_000],
]);
const ladder = (territory: string) =>
  (territory === "IND" ? ["149.0", "199.0", "249.0"] : ["1.99"]).map((price) => ({
    cents: toCents(price),
    price,
  }));

describe("derive", () => {
  const derived = derive(PRICES, equalized, {
    economyAt: (territory) => economies[territory],
    ladder,
    rule: defaultRule,
  });
  it("prices a territory below high income at its factor's plain point, the anchor at its own", () => {
    // India: 0.25 / 0.5 × (1999 / 2499) ≈ 0.40 of ₹499 ≈ ₹200 → ₹199.
    assert.deepEqual(derived.territories, { POL: "19.99", IND: "199.0" });
    assert.ok(Math.abs(derived.discount - 0.8) < 0.001);
  });
  it("leaves high income, a factor near 1 and a territory with no data to Apple, and names the last", () => {
    assert.deepEqual(derived.noData, ["TWN"]);
  });
  it("refuses an anchor with no price level", () => {
    assert.throws(
      () =>
        derive(PRICES, equalized, {
          economyAt: (territory) => (territory === "POL" ? undefined : economies[territory]),
          ladder,
          rule: defaultRule,
        }),
      Refusal,
    );
  });
});

describe("differences", () => {
  it("names each price that changes, comes or goes, and reads 199.0 as 199.00", () => {
    assert.deepEqual(
      differences(
        { IND: "199.00", BRA: "22.9", POL: "19.99" },
        { IND: "199.0", POL: "17.99", AGO: "1.99" },
      ),
      ["AGO — Apple's → 1.99", "BRA — 22.9 → Apple's", "POL — 19.99 → 17.99"],
    );
  });
});

afterEach(removeTemporary);

const stored = { POL: "24.99", IND: "499.00", BRA: "29.90", DEU: "4.99" };
const readEconomy = () => Promise.resolve(new Map(Object.entries(economies)));

const RULE_PATH = "scripts/store/pricing/rule.ts";
const OWN_RULE = readFileSync(new URL("../../../test/store/rule.ts", import.meta.url), "utf8");

/** An app whose `prices.json` is Example's, with no rule of its own. */
function app(): string {
  const root = temporaryDirectory();
  write(join(root, "store/pricing/prices.json"), readFileSync(keptPrices(), "utf8"));
  return root;
}

/** The same app with the fixture's rule as its own. */
function appWithRule(): string {
  const root = app();
  write(join(root, RULE_PATH), OWN_RULE);
  return root;
}

async function run(argv: string[], root: string) {
  const store = fakeStore({
    manual: { USA: "4.99" },
    ladders: {
      USA: ["3.99", "4.99"],
      POL: ["19.99", "24.99"],
      IND: ["149.0", "199.0", "249.0"],
      BRA: ["19.90", "29.90"],
    },
    equalized: stored,
  });
  return inProcess("store price-levels", () =>
    main([...argv, "--app", ASC_APP_ID], { asc: store.asc, readEconomy }, root),
  );
}

describe("main", () => {
  it("prices by the Tool's rule an app with none, and writes nothing without --write", async () => {
    const root = app();
    const before = readFileSync(join(root, "store/pricing/prices.json"), "utf8");
    const result = await run([], root);
    assert.equal(result.status, 0);
    assert.match(result.stdout, /the Tool's rule prices 1 other territories/);
    assert.match(result.stdout, /store price-levels — IND — 149.00 → 199.0/);
    assert.match(
      result.stdout,
      /1 price\(s\) differ; --write puts them in store\/pricing\/prices.json/,
    );
    assert.equal(readFileSync(join(root, "store/pricing/prices.json"), "utf8"), before);
  });
  it("--write puts the rule's prices in the file, and a second run finds nothing to change", async () => {
    const root = app();
    assert.equal((await run(["--write"], root)).status, 0);
    assert.match(readFileSync(join(root, "store/pricing/prices.json"), "utf8"), /"IND": "199.0"/);
    assert.match((await run([], root)).stdout, /already holds the rule's prices/);
  });
  it("prices by the app's rule in place of the Tool's", async () => {
    const result = await run([], appWithRule());
    assert.equal(result.status, 0);
    assert.match(result.stdout, /scripts\/store\/pricing\/rule.ts prices 2 other territories/);
    assert.match(result.stdout, /store price-levels — BRA — Apple's → 19.90/);
    assert.doesNotMatch(result.stdout, /IND — /);
  });
  it("prices by the module --rule names, even when the app keeps a rule of its own", async () => {
    const root = appWithRule();
    const named = join(root, "other-rule.ts");
    write(named, OWN_RULE);
    const result = await run(["--rule", named], root);
    assert.match(result.stdout, /other-rule.ts prices 2 other territories/);
  });
  it("refuses a module without the rule's functions, and a --rule that names no file", async () => {
    const root = app();
    const missing = await run(["--rule", join(root, "nowhere.ts")], root);
    assert.equal(missing.status, 1);
    assert.match(missing.stderr, /nowhere.ts is missing/);
    write(join(root, RULE_PATH), "export const snap = () => 0;\n");
    const lacking = await run([], root);
    assert.equal(lacking.status, 1);
    assert.match(lacking.stderr, /must export the functions verdictOf, territoryStyle and snap/);
  });
  it("loads an app's .ts rule from a typeless package without Node's warning", () => {
    const root = appWithRule();
    write(join(root, "package.json"), "{}");
    const loader = fileURLToPath(new URL("./rule.ts", import.meta.url));
    const script = `const { loadRule } = await import(${JSON.stringify(loader)});
      await loadRule(${JSON.stringify(join(root, "scripts/store/pricing/rule.ts"))}, ${JSON.stringify(root)});`;
    const result = spawnSync(process.execPath, ["--input-type=module", "-e", script], {
      encoding: "utf8",
    });
    assert.doesNotMatch(result.stderr, /MODULE_TYPELESS_PACKAGE_JSON/);
    assert.equal(result.status, 0);
  });
});
