// Holds `store discounts` to a table of Example's two in-app purchases, the prices typed by hand.

import assert from "node:assert/strict";
import { join } from "node:path";

import { afterEach, describe, it } from "vite-plus/test";

import { ASC_APP_ID, keptOffer, keptPrices, removeTemporary } from "#test/store/example-app.ts";
import { fakeStore, pointId } from "#test/store/test-store.ts";
import { inProcess } from "#test/store/test-tools.ts";

import { main } from "./discounts.ts";

afterEach(removeTemporary);

/** A store whose two in-app purchases' base prices Apple equalizes apart. */
function store() {
  return fakeStore({
    kind: "inAppPurchase",
    manual: {},
    ladders: { USA: ["3.49", "4.99"] },
    equalizedBy: {
      [pointId("USA", "4.99")]: {
        USA: "4.99",
        POL: "24.99",
        IND: "499.00",
        BRA: "29.90",
        DEU: "4.99",
      },
      [pointId("USA", "3.49")]: {
        USA: "3.49",
        POL: "17.49",
        IND: "349.00",
        BRA: "27.90",
        DEU: "3.49",
      },
    },
  });
}

async function run(root: string, argv = ["--prices", join(root, "store/pricing/offer.json")]) {
  const { asc, calls } = store();
  const result = await inProcess("store discounts", () =>
    main([...argv, "--app", ASC_APP_ID], { asc }, root),
  );
  return { ...result, calls };
}

/** Example's two files, each an in-app purchase's. */
const app = () =>
  keptOffer(undefined, {
    inAppPurchase: "2000000001",
    base: { territory: "USA", price: "4.99" },
    priceLevels: {
      anchor: "POL",
      floor: 0.3,
      keepAbove: 0.9,
      windows: [0.08, 0.15],
      years: { level: 2024, income: 2025 },
    },
    territories: { IND: "149.00", POL: "19.99" },
  });

describe("store discounts", () => {
  it("prints both prices and the discount of every territory, by hand or Apple's", async () => {
    const result = await run(app());
    assert.equal(result.status, 0, result.stderr);
    assert.equal(
      result.stdout,
      [
        "| territory | full | offer | discount | set by |",
        "| --- | --- | --- | --- | --- |",
        "| BRA | 29.9 | 27.9 | 6.6% | Apple |",
        "| DEU | 4.99 | 3.49 | 30.0% | Apple |",
        "| IND | 149 | 99 | 33.5% | the files |",
        "| POL | 19.99 | 13.99 | 30.0% | the files |",
        "| USA | 4.99 | 3.49 | 30.0% | the files |",
        "",
        "store discounts — BRA — 27.9 is 6.6% under 29.9, less than 20%",
        "store discounts — 1 of 5 territories are less than 20% under the full price.",
        "",
      ].join("\n"),
    );
    assert.ok(result.calls.every((call) => !call.includes("POST")));
  });
  it("refuses a file that names no full price", async () => {
    const result = await run(app(), ["--prices", keptPrices()]);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /names no fullPrice, so there is no discount to print/);
    assert.deepEqual(result.calls, []);
  });
});
