// Holds the Tool's price-level rule to numbers worked by hand.

import assert from "node:assert/strict";

import { describe, it } from "vite-plus/test";

import { defaultRule, factorOf, plainness, styleOf } from "./default-rule.ts";

const { snap, territoryStyle, verdictOf } = defaultRule;
const numbers = { floor: 0.3, keepAbove: 0.9 };
const anchor = { level: 0.5, discount: 0.8 };

describe("factorOf", () => {
  it("scales the anchor's discount by the territory's level against the anchor's", () => {
    assert.equal(factorOf(0.25, anchor, 0.3), 0.4);
  });
  it("never goes under the floor nor over 1", () => {
    assert.equal(factorOf(0.05, anchor, 0.3), 0.3);
    assert.equal(factorOf(1, anchor, 0.3), 1);
  });
});

describe("verdictOf", () => {
  it("prices a territory below high income whose factor is under keepAbove", () => {
    assert.deepEqual(verdictOf({ level: 0.25, highIncome: false }, anchor, numbers), {
      kind: "priced",
      factor: 0.4,
    });
  });
  it("leaves high income to Apple whatever its level", () => {
    assert.deepEqual(verdictOf({ level: 0.25, highIncome: true }, anchor, numbers), {
      kind: "high-income",
    });
  });
  it("leaves a factor at keepAbove or more to Apple", () => {
    assert.equal(verdictOf({ level: 0.6, highIncome: false }, anchor, numbers).kind, "near-apple");
  });
  it("leaves a territory no series covers to Apple", () => {
    assert.deepEqual(verdictOf(undefined, anchor, numbers), { kind: "no-data" });
  });
});

describe("styleOf", () => {
  it("finds the unit a price is whole in and its last digit there", () => {
    assert.deepEqual(styleOf(499), { unit: 1, ending: 9 });
    assert.deepEqual(styleOf(2990), { unit: 10, ending: 9 });
    assert.deepEqual(styleOf(49_900), { unit: 100, ending: 9 });
    assert.deepEqual(styleOf(7_900_000), { unit: 100_000, ending: 9 });
  });
});

describe("territoryStyle", () => {
  it("takes the style most of the ladder shares over a round equalized price", () => {
    assert.deepEqual(territoryStyle(300, [99, 199, 299, 300, 399], 200), { unit: 1, ending: 9 });
  });
  it("reads the style near the target, not at the ladder's far end", () => {
    const baht = [
      5900, 6900, 7900, 8900, 9900, 10_900, 109_000, 119_000, 129_000, 139_000, 149_000, 159_000,
      169_000,
    ];
    assert.deepEqual(territoryStyle(24_900, baht, 9000), { unit: 100, ending: 9 });
  });
  it("gives a tie to the equalized price's style", () => {
    assert.deepEqual(territoryStyle(49_900, [19_900, 20_000], 20_000), { unit: 100, ending: 9 });
  });
});

describe("plainness", () => {
  const rupees = styleOf(49_900);
  it("ranks a price in the territory's own style by its digits before the ending", () => {
    assert.equal(plainness(19_900, rupees), 1);
    assert.equal(plainness(14_900, rupees), 2);
  });
  it("ranks one unit finer, then round, after the own style", () => {
    assert.equal(plainness(18_990, rupees), 12);
    assert.equal(plainness(20_000, rupees), 21);
  });
  it("gives no rank to a price that ends another way", () => {
    assert.equal(plainness(18_950, rupees), null);
  });
});

describe("snap", () => {
  const ladder = [14_900, 17_900, 18_900, 19_900, 20_000, 22_900];
  it("takes the plainest point in the first window that holds one", () => {
    assert.equal(snap({ target: 18_500, style: styleOf(49_900) }, ladder, [0.08, 0.15]), 19_900);
  });
  it("takes the nearer of two as plain", () => {
    assert.equal(
      snap({ target: 18_000, style: styleOf(49_900) }, [17_900, 18_900], [0.08]),
      17_900,
    );
  });
  it("widens to the next window when the first holds none", () => {
    assert.equal(
      snap({ target: 17_000, style: styleOf(49_900) }, [14_900, 19_900], [0.08, 0.15]),
      14_900,
    );
  });
  it("measures a window as a share of the target: 8% below is inside 8%", () => {
    assert.equal(snap({ target: 200, style: styleOf(499) }, [184, 219], [0.08, 0.2]), 184);
  });
  it("falls back to the nearest point when no window holds one", () => {
    assert.equal(
      snap({ target: 10_000, style: styleOf(49_900) }, [14_900, 30_000], [0.08, 0.15]),
      14_900,
    );
  });
});
