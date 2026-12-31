// Holds `store pricing --offline` to the shape of the prices file alone: no `asc` call, whatever the verdict.

import assert from "node:assert/strict";
import { join } from "node:path";

import { afterAll, describe, it } from "vite-plus/test";

import {
  FULL_PRICE,
  keptOffer,
  keptPrices,
  OFFER,
  PRICES,
  removeTemporary,
} from "#test/store/example-app.ts";
import { NOWHERE, fakeAsc, inProcess, typing } from "#test/store/test-tools.ts";

import { main } from "./sync.ts";

afterAll(removeTemporary);

async function run(args: string[], root = NOWHERE) {
  const { asc, calls } = fakeAsc(() => undefined);
  const result = await inProcess("store pricing", () =>
    main(args, { asc, terminal: typing() }, root),
  );
  return { ...result, calls };
}

describe("store pricing --offline", () => {
  it("passes on Example's prices, with no asc call", async () => {
    const result = await run(["--offline", "--prices", keptPrices()]);
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /holds the base price and 2 territory price\(s\)/);
    assert.deepEqual(result.calls, []);
  });
  it("fails on a file that breaks its shape, with no asc call", async () => {
    const path = keptPrices({ ...PRICES, base: { territory: "usa", price: "4.99" } });
    const result = await run(["--offline", "--prices", path]);
    assert.equal(result.status, 1);
    assert.match(result.stdout, /store pricing — /);
    assert.match(result.stderr, /finding\(s\) in /);
    assert.deepEqual(result.calls, []);
  });
  for (const flag of ["--check", "--confirm"]) {
    it(`refuses ${flag} with it, with no asc call`, async () => {
      const result = await run(["--offline", flag]);
      assert.equal(result.status, 1);
      assert.match(result.stderr, /cannot be combined/);
      assert.deepEqual(result.calls, []);
    });
  }
});

/** The offline check of the offer the app at `root` keeps. */
const offline = (root: string) =>
  run(["--offline", "--prices", join(root, "store/pricing/offer.json")], root);

describe("store pricing --offline on an offer tied to its full price", () => {
  it("passes when every price keeps the discount", async () => {
    const result = await offline(keptOffer());
    assert.equal(result.status, 0, result.stdout + result.stderr);
    assert.deepEqual(result.calls, []);
  });
  it("fails on a price too near the full price, the base territory's included", async () => {
    const result = await offline(
      keptOffer({
        ...OFFER,
        base: { territory: "USA", price: "4.49" },
        territories: { IND: "129.00", POL: "13.99" },
      }),
    );
    assert.equal(result.status, 1);
    assert.match(
      result.stdout,
      /offer\.json · IND — 129\.00 is 13\.4% under 149\.00, less than 20%/,
    );
    assert.match(result.stdout, /offer\.json · USA — 4\.49 is 10\.0% under 4\.99, less than 20%/);
    assert.match(result.stderr, /2 finding\(s\) in store\/pricing\/offer\.json/);
  });
  it("takes a discount of exactly the minimum", async () => {
    const offer = {
      ...OFFER,
      base: { territory: "USA", price: "0.80" },
      territories: { POL: "0.56" },
    };
    const full = {
      ...FULL_PRICE,
      base: { territory: "USA", price: "1.00" },
      territories: { POL: "0.70" },
    };
    const result = await offline(keptOffer(offer, full));
    assert.equal(result.status, 0, result.stdout);
  });
  it("holds a discount under a hundredth of a percent as written", async () => {
    const result = await offline(
      keptOffer({
        ...OFFER,
        fullPrice: { file: "store/pricing/prices.json", minimumDiscount: 0.000_04 },
        base: { territory: "USA", price: "4.99" },
      }),
    );
    assert.equal(result.status, 1);
    assert.match(result.stdout, /USA — 4\.99 is 0\.0% under 4\.99, less than 0\.004%/);
  });
  it("fails on a territory only one of the files sets", async () => {
    const result = await offline(
      keptOffer({ ...OFFER, territories: { KEN: "1.99", POL: "13.99" } }),
    );
    assert.equal(result.status, 1);
    assert.match(result.stdout, /offer\.json · IND — only store\/pricing\/prices\.json sets it/);
    assert.match(result.stdout, /offer\.json · KEN — only store\/pricing\/offer\.json sets it/);
  });
  it("fails when the two files carry different priceLevels", async () => {
    const priceLevels = { ...OFFER.priceLevels, floor: 0.4 };
    const result = await offline(keptOffer({ ...OFFER, priceLevels }));
    assert.equal(result.status, 1);
    assert.match(
      result.stdout,
      /offer\.json · priceLevels — differs from that of store\/pricing\/prices\.json/,
    );
    assert.match(result.stderr, /1 finding\(s\) in store\/pricing\/offer\.json/);
  });
  it("fails on each file that names no inAppPurchase", async () => {
    const { inAppPurchase: _, ...offer } = OFFER;
    const result = await offline(keptOffer(offer, PRICES));
    assert.equal(result.status, 1);
    assert.match(result.stdout, /offer\.json · inAppPurchase — is missing/);
    assert.match(result.stdout, /prices\.json · inAppPurchase — is missing/);
    assert.match(result.stderr, /2 finding\(s\) in store\/pricing\/offer\.json/);
  });
  it("fails when both files name the same inAppPurchase", async () => {
    const result = await offline(keptOffer(OFFER, { ...PRICES, inAppPurchase: "2000000002" }));
    assert.equal(result.status, 1);
    assert.match(
      result.stdout,
      /offer\.json · inAppPurchase — 2000000002 is that of store\/pricing\/prices\.json too/,
    );
    assert.match(result.stderr, /1 finding\(s\) in store\/pricing\/offer\.json/);
  });
  it("fails when the file of the full price breaks its shape or is missing", async () => {
    const broken = await offline(
      keptOffer(OFFER, { ...PRICES, base: { territory: "x", price: "1" } }),
    );
    assert.equal(broken.status, 1);
    assert.match(
      broken.stdout,
      /store pricing — store\/pricing\/prices\.json · base\.territory — /,
    );
    const root = keptOffer({ ...OFFER, fullPrice: { file: "nowhere.json", minimumDiscount: 0.2 } });
    assert.match((await offline(root)).stdout, /nowhere\.json — is missing/);
  });
});
