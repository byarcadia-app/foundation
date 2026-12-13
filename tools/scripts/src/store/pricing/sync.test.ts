// Holds `store pricing` to Example's prices against a store answered by hand: the plan, `--check`'s
// verdict and the one write `--confirm` makes.

import assert from "node:assert/strict";

import { afterEach, describe, it } from "vite-plus/test";

import { ASC_APP_ID, keptPrices, PRICES, removeTemporary } from "#test/store/example-app.ts";
import { fakeStore, pointId } from "#test/store/test-store.ts";
import { NOWHERE, inProcess, typing } from "#test/store/test-tools.ts";

import { changesOf, describeChange, main, parseOptions } from "./sync.ts";

afterEach(removeTemporary);

const ladders = { USA: ["3.99", "4.99"], POL: ["19.99", "24.99"], IND: ["149.0", "199.0"] };

describe("parseOptions", () => {
  it("refuses --check with --confirm", () => {
    assert.throws(() => parseOptions(["--check", "--confirm"]), /pass one/);
  });
  for (const flag of ["--check", "--confirm"]) {
    it(`refuses --offline with ${flag}`, () => {
      assert.throws(() => parseOptions(["--offline", flag]), /cannot be combined/);
    });
  }
});

describe("changesOf", () => {
  const file = new Map([
    ["USA", "4.99"],
    ["POL", "19.99"],
    ["IND", "149.00"],
  ]);
  it("lists a new price, a changed one, one that returns to Apple's and a later one dropped", () => {
    const changes = changesOf(
      [
        { territory: "USA", price: "4.99", startDate: null, endDate: null },
        { territory: "IND", price: "199.0", startDate: null, endDate: null },
        { territory: "BRA", price: "19.9", startDate: null, endDate: null },
        { territory: "USA", price: "5.99", startDate: "2027-01-01", endDate: null },
      ],
      file,
    );
    assert.deepEqual(changes.map(describeChange), [
      "BRA — 19.9 → Apple's",
      "IND — 199.0 → 149.00",
      "POL — Apple's → 19.99",
      "USA — 5.99 from 2027-01-01 is dropped",
    ]);
  });
  it("lists a current price that ends, so the replace writes it with no end", () => {
    const store = [{ territory: "POL", price: "19.99", startDate: null, endDate: "2027-01-15" }];
    assert.deepEqual(changesOf(store, new Map([["POL", "19.99"]])).map(describeChange), [
      "POL — 19.99 until 2027-01-15 → 19.99",
    ]);
  });
  it("reads 149.0 and 149.00 as one price", () => {
    const store = [...file].map(([territory, price]) => ({
      territory,
      price: `${price}0`,
      startDate: null,
      endDate: null,
    }));
    assert.deepEqual(changesOf(store, file), []);
  });
});

/** `store pricing <argv>` on Example's prices against `manual`, a person typing `line`. */
async function run(argv: string[], manual: Record<string, string>, line?: string) {
  const store = fakeStore({ manual, ladders });
  const terminal = typing(line);
  const result = await inProcess("store pricing", () =>
    main(
      [...argv, "--prices", keptPrices(), "--app", ASC_APP_ID],
      { asc: store.asc, terminal },
      NOWHERE,
    ),
  );
  return { ...result, ...store, asked: terminal.asked };
}

describe("main", () => {
  it("prints every territory whose price changes and reads no ladder when none does", async () => {
    const plan = await run([], { USA: "4.99" });
    assert.equal(plan.status, 0);
    assert.match(plan.stdout, /IND — Apple's → 149.00\n.*POL — Apple's → 19.99\n/);
    assert.match(plan.stdout, /2 territory price\(s\) change, 0 refusal\(s\)/);
    const same = await run([], { USA: "4.99", POL: "19.99", IND: "149.0" });
    assert.ok(!same.calls.some((call) => call.includes("filter[territory]")));
  });
  it("refuses a price with no price point and a base territory that differs", async () => {
    const canada = fakeStore({ base: "CAN", manual: { CAN: "6.99" }, ladders });
    const plan = await inProcess("store pricing", () =>
      main(
        ["--check", "--prices", keptPrices(), "--app", ASC_APP_ID],
        {
          asc: canada.asc,
          terminal: typing(),
        },
        NOWHERE,
      ),
    );
    assert.equal(plan.status, 1);
    assert.match(plan.stdout, /refused: the schedule's base territory is CAN, the file's USA/);
    const store = fakeStore({ manual: { USA: "4.99" }, ladders: { ...ladders, IND: ["199.0"] } });
    const missing = await inProcess("store pricing", () =>
      main(
        ["--prices", keptPrices(), "--app", ASC_APP_ID],
        { asc: store.asc, terminal: typing() },
        NOWHERE,
      ),
    );
    assert.match(missing.stdout, /refused: IND has no price point at 149.00/);
  });
  it("--check exits 1 on a change and 0 when the store holds the file", async () => {
    assert.equal((await run(["--check"], { USA: "4.99" })).status, 1);
    assert.equal((await run(["--check"], { USA: "4.99", POL: "19.99", IND: "149.0" })).status, 0);
  });
  it("--confirm asks, then replaces the schedule with every price by hand", async () => {
    const applied = await run(["--confirm"], { USA: "4.99" }, "y");
    assert.equal(applied.status, 0);
    assert.deepEqual(applied.asked, [
      `Apply 2 change(s) to "the app's price schedule" (${ASC_APP_ID})? [y/N] `,
    ]);
    const [body] = applied.sent.bodies;
    assert.match(JSON.stringify(body), new RegExp(pointId("IND", "149.0")));
    assert.match(JSON.stringify(body), new RegExp(pointId("USA", "4.99")));
    assert.match(applied.stdout, /replaced the schedule with 3 manual price\(s\)/);
  });
  it("--confirm writes nothing without a y, nor without a terminal", async () => {
    assert.deepEqual((await run(["--confirm"], { USA: "4.99" }, "")).sent.bodies, []);
    const headless = await run(["--confirm"], { USA: "4.99" });
    assert.equal(headless.status, 1);
    assert.deepEqual(headless.calls, []);
  });
  it("prices the in-app purchase the file names, with no app id, and replaces its schedule", async () => {
    const store = fakeStore({ kind: "inAppPurchase", manual: { USA: "4.99" }, ladders });
    const prices = keptPrices({ ...PRICES, inAppPurchase: "6400000001" });
    const applied = await inProcess("store pricing", () =>
      main(["--confirm", "--prices", prices], { asc: store.asc, terminal: typing("y") }, NOWHERE),
    );
    assert.equal(applied.status, 0);
    assert.match(applied.stdout, /2 territory price\(s\) change/);
    assert.ok(
      store.calls.includes(
        "api GET /v1/inAppPurchasePriceSchedules/6400000001/baseTerritory --output json",
      ),
    );
    assert.ok(
      store.calls.some((call) =>
        call.startsWith("api GET /v2/inAppPurchases/6400000001/pricePoints"),
      ),
    );
    assert.ok(!store.calls.some((call) => call.includes("appPriceSchedules")));
    const [body] = store.sent.bodies;
    assert.match(
      JSON.stringify(body),
      /"inAppPurchase":\{"data":\{"type":"inAppPurchases","id":"6400000001"\}\}/,
    );
  });
  it("refuses an in-app purchase that is not a numeric id", async () => {
    const store = fakeStore({ manual: {}, ladders });
    const prices = keptPrices({ ...PRICES, inAppPurchase: "com.example.lifetime" });
    const broken = await inProcess("store pricing", () =>
      main(["--check", "--prices", prices], { asc: store.asc, terminal: typing() }, NOWHERE),
    );
    assert.equal(broken.status, 1);
    assert.match(
      broken.stdout,
      /inAppPurchase — an in-app purchase is its numeric App Store Connect id/,
    );
    assert.deepEqual(store.calls, []);
  });
  it("stops on a broken file before any read of the store", async () => {
    const store = fakeStore({ manual: {}, ladders });
    const broken = await inProcess("store pricing", () =>
      main(
        ["--confirm", "--prices", keptPrices({ ...PRICES, territories: {} })],
        {
          asc: store.asc,
          terminal: typing("y"),
        },
        NOWHERE,
      ),
    );
    assert.equal(broken.status, 1);
    assert.match(broken.stdout, /the anchor POL has no price by hand/);
    assert.deepEqual(store.calls, []);
  });
});
