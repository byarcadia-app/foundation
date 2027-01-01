import { describe, expect, test } from "vite-plus/test";

import { app, run } from "#test/fixture.ts";

const USAGE =
  "Usage: bascripts mcp setup | skills sync | types | simulator <agent-device arguments> | licences [--check] [--file <path>] [--standard <dir>] | privacy-promises | store listing | store shots | store pricing | store price-levels | store discounts | store shots-export | store status\n";

describe("bascripts", () => {
  test.each([
    [[]],
    [["mcp"]],
    [["skills"]],
    [["sync"]],
    [["types", "--write"]],
    [["privacy-promises", "extra"]],
    [["licences", "--write"]],
    [["licences", "extra"]],
    [["licences", "--file"]],
    [["toString"]],
    [["store"]],
    [["store", "toString"]],
    [["store", "export"]],
  ])("prints its usage and exits 2 on %j", (args) => {
    const { status, stderr, stdout } = run(app(), args);
    expect(stderr).toBe(USAGE);
    expect(stdout).toBe("");
    expect(status).toBe(2);
  });
});
