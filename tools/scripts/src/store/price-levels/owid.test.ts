// Holds the reading of Our World in Data's CSV to rows typed by hand, offline.

import assert from "node:assert/strict";

import { describe, it } from "vite-plus/test";
import * as z from "zod/mini";

import { Refusal } from "#src/store/script.ts";

import { economiesOf, economyOf, parseCsv, valuesOf } from "./owid.ts";

describe("parseCsv", () => {
  it("keeps a comma and a doubled quote inside quotes", () => {
    assert.deepEqual(parseCsv('Entity,Code\n"Korea, ""South""",KOR\n'), [
      ["Entity", "Code"],
      ['Korea, "South"', "KOR"],
    ]);
  });
});

describe("valuesOf", () => {
  const rows = parseCsv(
    [
      "Entity,Code,Year,Level",
      "Poland,POL,2023,0.45",
      "Poland,POL,2024,0.49",
      "India,IND,2024,0.24",
      "Brazil,BRA,2023,0.49",
      "Brazil,BRA,2024,",
      "World,,2024,0.6",
    ].join("\n"),
  );
  it("reads each code's value of the pinned year only, skipping empty cells and rows with no code", () => {
    assert.deepEqual(
      valuesOf(rows, { column: "Level", year: 2024 }, z.coerce.number()),
      new Map([
        ["POL", 0.49],
        ["IND", 0.24],
      ]),
    );
  });
  it("refuses a year with no value at all", () => {
    assert.throws(
      () => valuesOf(rows, { column: "Level", year: 2030 }, z.coerce.number()),
      Refusal,
    );
  });
  it("refuses a value its schema does not read", () => {
    assert.throws(
      () => valuesOf(rows, { column: "Level", year: 2024 }, z.coerce.number().check(z.gt(0.3))),
      Refusal,
    );
  });
  it("refuses a CSV without the column", () => {
    assert.throws(() => valuesOf(rows, { column: "Income", year: 2024 }, z.string()), Refusal);
  });
});

describe("economiesOf", () => {
  const economies = economiesOf(
    new Map([
      ["POL", 0.49],
      ["IND", 0.24],
      ["OWID_KOS", 0.4],
      ["TWN", 0.5],
    ]),
    new Map([
      ["POL", "High-income countries"],
      ["IND", "Lower-middle-income countries"],
      ["OWID_KOS", "Upper-middle-income countries"],
    ]),
  );
  it("joins the two series and reads high income", () => {
    assert.deepEqual(economyOf(economies, "POL"), { level: 0.49, highIncome: true });
    assert.deepEqual(economyOf(economies, "IND"), { level: 0.24, highIncome: false });
  });
  it("reads Kosovo under Our World in Data's own code", () => {
    assert.deepEqual(economyOf(economies, "XKS"), { level: 0.4, highIncome: false });
  });
  it("leaves out a code one series lacks", () => {
    assert.equal(economyOf(economies, "TWN"), undefined);
  });
});
