// Holds `store listing --offline` to the Listing rules alone: no `asc` call, whatever the verdict.

import assert from "node:assert/strict";
import { join } from "node:path";

import { afterAll, describe, it } from "vite-plus/test";

import { keptListing, removeTemporary, write } from "#test/store/example-app.ts";
import { NOWHERE, fakeAsc, inProcess, typing } from "#test/store/test-tools.ts";

import { main } from "./sync.ts";

afterAll(removeTemporary);

async function run(args: string[]) {
  const { asc, calls } = fakeAsc(() => undefined);
  const result = await inProcess("store listing", () =>
    main(args, { asc, terminal: typing() }, NOWHERE),
  );
  return { ...result, calls };
}

describe("store listing --offline", () => {
  it("passes on a listing that keeps its rules, with no asc call", async () => {
    const result = await run(["--offline", "--listing", keptListing()]);
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /keeps every rule/);
    assert.deepEqual(result.calls, []);
  });
  it("fails on a blocked term, with no asc call", async () => {
    const listing = keptListing();
    write(
      join(listing, "version", "1.0.0", "en-US.json"),
      JSON.stringify({ keywords: "sunrise", description: "A weather forecast.", whatsNew: "New." }),
    );
    const result = await run(["--offline", "--listing", listing]);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /finding\(s\) by the listing's rules/);
    assert.match(result.stderr, /finding\(s\) in /);
    assert.deepEqual(result.calls, []);
  });
  for (const flag of ["--check", "--confirm", "--pull", "--stats"]) {
    it(`refuses ${flag} with it, with no asc call`, async () => {
      const result = await run(["--offline", flag]);
      assert.equal(result.status, 1);
      assert.match(result.stderr, /cannot be combined/);
      assert.deepEqual(result.calls, []);
    });
  }
});
