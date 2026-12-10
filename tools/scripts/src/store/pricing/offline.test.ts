// Holds `store pricing --offline` to the shape of the prices file alone: no `asc` call, whatever the verdict.

import assert from "node:assert/strict";

import { afterAll, describe, it } from "vite-plus/test";

import { keptPrices, PRICES, removeTemporary } from "#test/store/example-app.ts";
import { NOWHERE, fakeAsc, inProcess, typing } from "#test/store/test-tools.ts";

import { main } from "./sync.ts";

afterAll(removeTemporary);

async function run(args: string[]) {
  const { asc, calls } = fakeAsc(() => undefined);
  const result = await inProcess("store pricing", () =>
    main(args, { asc, terminal: typing() }, NOWHERE),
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
