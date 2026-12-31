// Holds the derivation of `store price-levels` to Example's prices and economies typed by hand.

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { afterEach, describe, it } from "vite-plus/test";

import { requirePrices, toCents } from "#src/store/pricing/prices.ts";
import { main as pricing } from "#src/store/pricing/sync.ts";
import { Refusal } from "#src/store/script.ts";
import {
  ASC_APP_ID,
  FULL_PRICE,
  keptOffer,
  keptPrices,
  OFFER,
  PRICES,
  removeTemporary,
  temporaryDirectory,
  write,
} from "#test/store/example-app.ts";
import { fakeStore } from "#test/store/test-store.ts";
import { fakeAsc, inProcess, typing } from "#test/store/test-tools.ts";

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

const offerEqualized = {
  USA: "3.49",
  POL: "17.49",
  IND: "349.00",
  BRA: "19.90",
  KEN: "399.00",
  DEU: "3.49",
};
const offerLadders = {
  USA: ["3.49"],
  POL: ["13.99", "17.49"],
  IND: ["79.0", "99.0", "119.0", "129.0", "139.0", "149.0", "169.0"],
  BRA: ["17.9", "18.9", "19.9"],
  KEN: ["99.0", "159.0"],
};
/** Kenya is priced by the rule, and the full price leaves it to Apple. */
const tiedEconomies = { ...economies, KEN: { level: 0.25, highIncome: false } };

const FULL: typeof PRICES = {
  ...FULL_PRICE,
  territories: { BRA: "22.90", IND: "149.00", POL: "19.99" },
};

async function runOffer(root: string, argv: string[] = [], ladders = offerLadders) {
  const store = fakeStore({
    kind: "inAppPurchase",
    manual: { USA: "3.49" },
    ladders,
    equalized: offerEqualized,
  });
  const result = await inProcess("store price-levels", () =>
    main(
      [...argv, "--prices", join(root, "store/pricing/offer.json")],
      {
        asc: store.asc,
        readEconomy: () => Promise.resolve(new Map(Object.entries(tiedEconomies))),
      },
      root,
    ),
  );
  return { ...result, calls: store.calls };
}

const pricesAt = (root: string, file: string) =>
  requirePrices(join(root, "store/pricing", file), root);

describe("main on an offer tied to its full price", () => {
  it("lowers each offer that is too near to a plain point the discount under the full price", async () => {
    const root = keptOffer(OFFER, FULL);
    const result = await runOffer(root, ["--write"]);
    assert.equal(result.status, 0, result.stderr);
    // India: the rule sets ₹139; 20% under ₹149 is ₹119.20, so ₹119.
    assert.match(
      result.stdout,
      /store price-levels — IND — lowered from 139\.0 to 119\.0, to stay 20% under 149\.00/,
    );
    // Brazil: the rule leaves the offer to Apple, whose R$19.90 is 13% under R$22.90.
    assert.match(result.stdout, /BRA — lowered from 19\.9 to 17\.9, to stay 20% under 22\.90/);
    assert.deepEqual(pricesAt(root, "offer.json").territories, {
      BRA: "17.9",
      IND: "119.0",
      POL: "13.99",
    });
  });
  it("sets the territories of the full price, and names one it leaves to Apple as that does", async () => {
    const root = keptOffer(OFFER, FULL);
    const result = await runOffer(root, ["--write"]);
    assert.match(result.stdout, /KEN — left to Apple, as store\/pricing\/prices\.json leaves it/);
    const offline = await inProcess("store pricing", () =>
      pricing(
        ["--offline", "--prices", join(root, "store/pricing/offer.json")],
        { asc: fakeAsc(() => undefined).asc, terminal: typing() },
        root,
      ),
    );
    assert.equal(offline.status, 0, offline.stdout);
    assert.match((await runOffer(root)).stdout, /already holds the rule's prices/);
  });
  it("keeps the anchor's price and the full price's file, and says the anchor is too near", async () => {
    const offer = { ...OFFER, territories: { IND: "99.00", POL: "17.49" } };
    const root = keptOffer(offer, FULL);
    const full = readFileSync(join(root, "store/pricing/prices.json"), "utf8");
    const result = await runOffer(root, ["--write"]);
    assert.equal(result.status, 0, result.stderr);
    assert.match(
      result.stdout,
      /store price-levels — POL — 17\.49 is 12\.5% under 19\.99, less than 20%/,
    );
    assert.equal(pricesAt(root, "offer.json").territories.POL, "17.49");
    assert.equal(readFileSync(join(root, "store/pricing/prices.json"), "utf8"), full);
  });
  it("names the anchor when the full price's file does not set it, as the offline check will", async () => {
    const full = {
      ...FULL,
      priceLevels: { ...FULL.priceLevels, anchor: "IND" },
      territories: { BRA: "22.90", IND: "149.00" },
    };
    const result = await runOffer(keptOffer(OFFER, full), ["--write"]);
    assert.equal(result.status, 0, result.stderr);
    assert.match(
      result.stdout,
      /store price-levels — POL — only store\/pricing\/offer\.json sets it/,
    );
  });
  it("refuses a territory with no price point low enough, and writes nothing", async () => {
    const root = keptOffer(OFFER, FULL);
    const before = readFileSync(join(root, "store/pricing/offer.json"), "utf8");
    const result = await runOffer(root, ["--write"], { ...offerLadders, IND: ["129.0", "139.0"] });
    assert.equal(result.status, 1);
    assert.match(result.stderr, /IND lists no price point 20% under 149\.00/);
    assert.equal(readFileSync(join(root, "store/pricing/offer.json"), "utf8"), before);
  });
  it("reads each territory's price points once", async () => {
    const result = await runOffer(keptOffer(OFFER, FULL));
    const reads = result.calls.filter((call) => call.includes("filter[territory]="));
    assert.equal(reads.length, new Set(reads).size);
  });
});
