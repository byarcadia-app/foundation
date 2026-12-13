// Holds the reads and the write of the app's price schedule to a store answered by hand, offline.

import assert from "node:assert/strict";

import { describe, it } from "vite-plus/test";

import { Refusal } from "#src/store/script.ts";
import { ASC_APP_ID } from "#test/store/example-app.ts";
import { fakeStore, pointId } from "#test/store/test-store.ts";
import { fakeAsc } from "#test/store/test-tools.ts";

import {
  allowSlowPages,
  pointAt,
  readBaseTerritory,
  readEqualized,
  readLadder,
  readManualPrices,
  replaceSchedule,
  scheduleBody,
  storeToday,
} from "./schedule.ts";

describe("allowSlowPages", () => {
  it("sets a long request timeout and keeps one the caller set", () => {
    const unset: Record<string, string> = {};
    allowSlowPages(unset);
    assert.equal(unset.ASC_TIMEOUT, "120s");
    const set = { ASC_TIMEOUT: "30s" };
    allowSlowPages(set);
    assert.equal(set.ASC_TIMEOUT, "30s");
  });
});

describe("storeToday", () => {
  it("counts the day in US Pacific time, as App Store Connect does", () => {
    assert.equal(storeToday(new Date("2026-12-10T05:00:00Z")), "2026-12-09");
    assert.equal(storeToday(new Date("2026-12-10T09:00:00Z")), "2026-12-10");
  });
});

describe("readBaseTerritory", () => {
  it("reads the schedule's base territory", () => {
    const { asc, calls } = fakeStore({ manual: {}, ladders: {} });
    assert.equal(readBaseTerritory(asc, { app: ASC_APP_ID }), "USA");
    assert.deepEqual(calls, [
      "api GET /v1/appPriceSchedules/1000000001/baseTerritory --output json",
    ]);
  });
});

describe("readManualPrices", () => {
  it("reads each price set by hand with its price, a started one with no start date", () => {
    const { asc } = fakeStore({
      manual: [
        ["USA", "4.99", null],
        ["POL", "24.99", "2026-01-01"],
        ["POL", "19.99", "2027-01-01"],
      ],
      ladders: {},
    });
    assert.deepEqual(readManualPrices(asc, { app: ASC_APP_ID }, "2026-12-09"), [
      { territory: "USA", price: "4.99", startDate: null, endDate: null },
      { territory: "POL", price: "24.99", startDate: null, endDate: null },
      { territory: "POL", price: "19.99", startDate: "2027-01-01", endDate: null },
    ]);
  });
  it("leaves out a price that has ended", () => {
    const { asc } = fakeAsc(() => ({
      data: [
        {
          type: "appPrices",
          attributes: { startDate: null, endDate: "2026-12-01" },
          relationships: {
            appPricePoint: { data: { type: "appPricePoints", id: "p" } },
            territory: { data: { type: "territories", id: "USA" } },
          },
        },
      ],
      included: [{ type: "appPricePoints", id: "p", attributes: { customerPrice: "3.99" } }],
    }));
    assert.deepEqual(readManualPrices(asc, { app: ASC_APP_ID }, "2026-12-09"), []);
  });
  it("refuses a reply that runs past one page", () => {
    const { asc } = fakeAsc(() => ({ data: [], included: [], links: { next: "https://next" } }));
    assert.throws(() => readManualPrices(asc, { app: ASC_APP_ID }), Refusal);
  });
});

/** A price point whose id is its price. */
const row = (price: string) => ({
  type: "appPricePoints",
  id: price,
  attributes: { customerPrice: price },
});

describe("readLadder and pointAt", () => {
  const { asc, calls } = fakeStore({ manual: {}, ladders: { IND: ["199.0", "149.0"] } });
  const ladder = readLadder(asc, { app: ASC_APP_ID }, "IND");
  it("lists a territory's paid price points, cheapest first", () => {
    assert.deepEqual(
      ladder.map((point) => point.price),
      ["149.0", "199.0"],
    );
    assert.deepEqual(calls, [
      "api GET /v1/apps/1000000001/appPricePoints --query filter[territory]=IND --query limit=200 --output json",
    ]);
  });
  it("follows each next page in its own call", () => {
    const next = "https://api.appstoreconnect.apple.com/v1/apps/1000000001/appPricePoints?cursor=A";
    const paged = fakeAsc((call) =>
      call.startsWith(`api GET ${next}`)
        ? { data: [row("0.99")] }
        : { data: [row("1.99")], links: { next } },
    );
    assert.deepEqual(
      readLadder(paged.asc, { app: ASC_APP_ID }, "USA").map((point) => point.price),
      ["0.99", "1.99"],
    );
    assert.equal(paged.calls[1], `api GET ${next} --output json`);
  });
  it("finds a price's point whatever its decimals, and refuses a price with none", () => {
    assert.equal(pointAt(ladder, "IND", "149.00").id, pointId("IND", "149.0"));
    assert.throws(() => pointAt(ladder, "IND", "150.00"), /IND has no price point at 150.00/);
  });
});

describe("readEqualized", () => {
  it("reads an in-app purchase's price point from its own equalizations", () => {
    const { asc, calls } = fakeStore({
      kind: "inAppPurchase",
      manual: {},
      ladders: {},
      equalized: { POL: "24.99" },
    });
    const usa = { id: "usa", cents: 499, price: "4.99" };
    assert.deepEqual(
      readEqualized(asc, usa, { inAppPurchase: "6400000001" }),
      new Map([["POL", 2499]]),
    );
    assert.match(calls[0] ?? "", /^api GET \/v1\/inAppPurchasePricePoints\/usa\/equalizations /);
  });
  it("reads each territory's equalized price in cents", () => {
    const { asc } = fakeStore({
      manual: {},
      ladders: {},
      equalized: { POL: "24.99", IND: "499.0" },
    });
    const usa = { id: pointId("USA", "4.99"), cents: 499, price: "4.99" };
    assert.deepEqual(
      readEqualized(asc, usa),
      new Map([
        ["POL", 2499],
        ["IND", 49_900],
      ]),
    );
  });
});

describe("replaceSchedule", () => {
  const points = new Map([
    ["USA", { id: "u", cents: 499, price: "4.99" }],
    ["POL", { id: "p", cents: 1999, price: "19.99" }],
  ]);
  it("posts one schedule of every price by hand, from today on", () => {
    const { asc, sent } = fakeStore({ manual: {}, ladders: {} });
    replaceSchedule(asc, { app: ASC_APP_ID }, { base: "USA", points });
    assert.deepEqual(sent.bodies, [scheduleBody({ app: ASC_APP_ID }, { base: "USA", points })]);
    assert.deepEqual(scheduleBody({ app: ASC_APP_ID }, { base: "USA", points }), {
      data: {
        type: "appPriceSchedules",
        attributes: {},
        relationships: {
          app: { data: { type: "apps", id: ASC_APP_ID } },
          baseTerritory: { data: { type: "territories", id: "USA" } },
          manualPrices: {
            data: [
              { type: "appPrices", id: "${price-USA}" },
              { type: "appPrices", id: "${price-POL}" },
            ],
          },
        },
      },
      included: [
        {
          type: "appPrices",
          id: "${price-USA}",
          attributes: { startDate: null, endDate: null },
          relationships: { appPricePoint: { data: { type: "appPricePoints", id: "u" } } },
        },
        {
          type: "appPrices",
          id: "${price-POL}",
          attributes: { startDate: null, endDate: null },
          relationships: { appPricePoint: { data: { type: "appPricePoints", id: "p" } } },
        },
      ],
    });
  });
  it("names an in-app purchase's schedule, prices and points for its write", () => {
    const iap = { inAppPurchase: "6400000001" };
    const { data, included } = scheduleBody(iap, { base: "USA", points });
    assert.equal(data.type, "inAppPurchasePriceSchedules");
    assert.deepEqual(data.relationships?.inAppPurchase, {
      data: { type: "inAppPurchases", id: "6400000001" },
    });
    assert.deepEqual(included[0], {
      type: "inAppPurchasePrices",
      id: "${price-USA}",
      attributes: { startDate: null, endDate: null },
      relationships: {
        inAppPurchasePricePoint: { data: { type: "inAppPurchasePricePoints", id: "u" } },
      },
    });
  });
  it("never posts a schedule without its base territory's price", () => {
    const { asc, sent } = fakeStore({ manual: {}, ladders: {} });
    assert.throws(() => replaceSchedule(asc, { app: ASC_APP_ID }, { base: "CAN", points }));
    assert.deepEqual(sent.bodies, []);
  });
});
