// Holds `store shots --offline` to the Store shot files alone: no `asc` call, whatever the verdict.

import { join } from "node:path";

import { afterAll, describe, expect, it } from "vite-plus/test";

import { keptListing, removeTemporary, temporaryDirectory } from "#test/store/example-app.ts";
import { writePng } from "#test/store/png-fixtures.ts";
import { NOWHERE, fakeAsc, inProcess, typing } from "#test/store/test-tools.ts";

import { main } from "./sync.ts";

afterAll(removeTemporary);

const LOCALES = ["en-US", "en-GB", "de-DE", "pl"];

async function run(args: string[]) {
  const { asc, calls } = fakeAsc(() => undefined);
  const result = await inProcess("store shots", () =>
    main(args, { asc, terminal: typing() }, NOWHERE),
  );
  return { ...result, calls };
}

/** Example's Store shots: each locale holds the same two files. */
function folder(): string {
  const shots = temporaryDirectory();
  for (const locale of LOCALES) {
    for (const file of ["01-lock.png", "02-home.png"]) {
      writePng(join(shots, locale, file));
    }
  }
  return shots;
}

describe("store shots --offline", () => {
  it("passes on Store shots that keep their rules, with no asc call", async () => {
    const result = await run(["--offline", "--shots", folder(), "--listing", keptListing()]);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("keeps every rule");
    expect(result.calls).toEqual([]);
  });
  it("fails on locales with no Store shot, with no asc call", async () => {
    const result = await run([
      "--offline",
      "--shots",
      temporaryDirectory(),
      "--listing",
      keptListing(),
    ]);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("finding(s) by the Store shots' rules");
    expect(result.calls).toEqual([]);
  });
  it.each(["--check", "--confirm"])("refuses %s with it, with no asc call", async (flag) => {
    const result = await run(["--offline", flag]);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("cannot be combined");
    expect(result.calls).toEqual([]);
  });
});
