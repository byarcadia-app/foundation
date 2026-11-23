import { expect, test } from "vite-plus/test";

import { satisfies } from "./ranges.ts";

test("a caret range takes its version up to the next major, the next minor on 0.x, the next patch on 0.0.x", () => {
  expect(satisfies("5.105.0", "^5.0.0")).toBe(true);
  expect(satisfies("6.0.0", "^5.0.0")).toBe(false);
  expect(satisfies("4.85.1", "^4.78.0")).toBe(true);
  expect(satisfies("4.77.9", "^4.78.0")).toBe(false);
  expect(satisfies("0.45.4", "^0.45.0")).toBe(true);
  expect(satisfies("0.46.0", "^0.45.0")).toBe(false);
  expect(satisfies("0.44.9", "^0.45.0")).toBe(false);
  expect(satisfies("0.0.3", "^0.0.3")).toBe(true);
  expect(satisfies("0.0.4", "^0.0.3")).toBe(false);
});

test("a `>=` range takes its version and every later one", () => {
  expect(satisfies("0.86.3", ">=0.86")).toBe(true);
  expect(satisfies("1.0.0", ">=0.86")).toBe(true);
  expect(satisfies("0.85.9", ">=0.86")).toBe(false);
  expect(satisfies("57.0.24", ">=57.0.0")).toBe(true);
  expect(satisfies("56.9.9", ">=57.0.0")).toBe(false);
});

test("a range of `||` alternatives holds when any alternative holds", () => {
  expect(satisfies("26.1.0", "^26.0.0 || ^27.0.0")).toBe(true);
  expect(satisfies("27.2.0", "^26.0.0 || ^27.0.0")).toBe(true);
  expect(satisfies("28.0.0", "^26.0.0 || ^27.0.0")).toBe(false);
  expect(satisfies("25.9.9", "^26.0.0 || ^27.0.0")).toBe(false);
  expect(satisfies("0.5.0", "^0.4.0 || ^0.5.0 || >=1.0")).toBe(true);
  expect(satisfies("3.0.0", "^0.4.0 || ^0.5.0 || >=1.0")).toBe(true);
  expect(satisfies("0.6.0", "^0.4.0 || ^0.5.0 || >=1.0")).toBe(false);
});

test("an unparsed alternative throws even when an earlier one holds", () => {
  expect(() => satisfies("1.0.0", "^1.0.0 || ~2.0.0")).toThrow("~2.0.0");
  expect(() => satisfies("1.0.0", "^1.0.0 ||")).toThrow("form this check does not parse");
});

test("a range or a version of another form throws, so a new form is handled on purpose", () => {
  for (const range of ["~1.2.3", "1.89.0", "^1.0", ">=1", ">=1.0 <2.0.0"]) {
    expect(() => satisfies("1.0.0", range), range).toThrow(range);
  }
  for (const version of ["1.0", "1.0.0-beta.1", "npm:vite@1.0.0", "^1.0.0"]) {
    expect(() => satisfies(version, "^1.0.0"), version).toThrow(version);
  }
});
