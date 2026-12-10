// Holds `prices.json`'s shape to Example's prices and to files that break it, offline.

import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";

import { afterEach, describe, it } from "vite-plus/test";

import { Refusal } from "#src/store/script.ts";
import { keptPrices, PRICES, removeTemporary } from "#test/store/example-app.ts";
import { NOWHERE } from "#test/store/test-tools.ts";

import {
  loadPrices,
  type Prices,
  pricesSchema,
  requirePrices,
  toCents,
  writePrices,
} from "./prices.ts";

afterEach(removeTemporary);

/** The findings of `prices`, each without the path it opens with. */
function findingsOf(prices: Prices): string[] {
  const loaded = loadPrices(keptPrices(prices), NOWHERE);
  return "findings" in loaded
    ? loaded.findings.map((finding) => finding.replace(/^.*?prices\.json/, ""))
    : [];
}

describe("loadPrices", () => {
  it("reads Example's prices", () => {
    assert.deepEqual(loadPrices(keptPrices(), NOWHERE), { prices: PRICES });
  });
  it("names a code that is not Apple's and a price that is not a decimal", () => {
    assert.deepEqual(findingsOf({ ...PRICES, territories: { Ind: "149", POL: "19,99" } }), [
      " · territories.POL — a price is a decimal, e.g. 19.99",
      " · territories.Ind — a territory is Apple's three-letter code, e.g. POL",
    ]);
  });
  it("needs the anchor's price by hand and keeps the base's out of the territories", () => {
    assert.deepEqual(findingsOf({ ...PRICES, territories: { USA: "4.99" } }), [
      " · territories.USA — the base territory's price is `base.price`",
      " · territories — the anchor POL has no price by hand",
    ]);
  });
  it("holds the rule's numbers in order", () => {
    const priceLevels = { ...PRICES.priceLevels, floor: 0.9, windows: [0.15, 0.08] };
    assert.deepEqual(findingsOf({ ...PRICES, priceLevels }), [
      " · priceLevels.floor — is under keepAbove",
      " · priceLevels.windows.1 — each window is wider than the one before",
    ]);
  });
  it("holds the territories in alphabetical order", () => {
    assert.deepEqual(findingsOf({ ...PRICES, territories: { POL: "19.99", IND: "149.00" } }), [
      " · territories — the codes are in alphabetical order",
    ]);
  });
  it("names a missing file and one that is not JSON", () => {
    const path = keptPrices();
    const missing = loadPrices(`${path}.gone`, NOWHERE);
    assert.ok("findings" in missing && String(missing.findings).includes("is missing"));
    writeFileSync(path, "{");
    const broken = loadPrices(path, NOWHERE);
    assert.ok("findings" in broken && String(broken.findings).includes("is not JSON"));
  });
});

describe("toCents", () => {
  it("turns a decimal price into whole cents", () => {
    assert.deepEqual(["4.99", "19.9", "149", "0.07"].map(toCents), [499, 1990, 14900, 7]);
  });
});

describe("pricesSchema", () => {
  it("parses Example's prices and refuses a key it does not know", () => {
    assert.deepEqual(pricesSchema.parse(PRICES), PRICES);
    assert.equal(pricesSchema.safeParse({ ...PRICES, extra: 1 }).success, false);
  });
});

describe("requirePrices", () => {
  it("gives the file's prices", () => {
    assert.deepEqual(requirePrices(keptPrices(), NOWHERE), PRICES);
  });
  it("refuses with each finding when the file breaks a rule", () => {
    const path = keptPrices({ ...PRICES, territories: { POL: "19,99" } });
    assert.throws(
      () => requirePrices(path, NOWHERE),
      (error: Error) =>
        error instanceof Refusal &&
        error.message.includes(`${path} does not hold:`) &&
        error.message.includes("territories.POL — a price is a decimal, e.g. 19.99"),
    );
  });
});

describe("writePrices", () => {
  it("writes the territories in alphabetical order, the order loadPrices holds the file to", () => {
    const path = keptPrices();
    const territories = { POL: "19.99", IND: "149.00", DEU: "5.49" };
    writePrices(path, { ...PRICES, territories });
    const loaded = loadPrices(path, NOWHERE);
    assert.deepEqual(loaded, { prices: { ...PRICES, territories } });
    assert.ok("prices" in loaded);
    assert.deepEqual(Object.keys(loaded.prices.territories), ["DEU", "IND", "POL"]);
  });
  it("ends the file with a newline", () => {
    const path = keptPrices();
    writePrices(path, PRICES);
    assert.ok(readFileSync(path, "utf8").endsWith("}\n"));
  });
});
