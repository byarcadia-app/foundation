// Holds `store shots-export` to the refusals that need no browser: a flag it does not take and a
// Canvas runtime cache that is missing.

import assert from "node:assert/strict";

import { afterEach, describe, it } from "vite-plus/test";

import { removeTemporary, temporaryDirectory } from "#test/store/example-app.ts";
import { inProcess } from "#test/store/test-tools.ts";

import { main } from "./command.ts";

afterEach(removeTemporary);

describe("main", () => {
  it("takes no flag", async () => {
    const result = await inProcess("store shots-export", () =>
      main(["--board", "x"], temporaryDirectory()),
    );
    assert.equal(result.status, 1);
    assert.match(result.stderr, /usage: bascripts store shots-export/);
  });
  it.skipIf(process.platform !== "darwin")(
    "refuses before it starts a browser when the Canvas runtime cache is missing",
    async () => {
      const result = await inProcess("store shots-export", () => main([], temporaryDirectory()));
      assert.equal(result.status, 1);
      assert.match(result.stderr, /the Canvas runtime cache is missing in \.cache\/canvas\//);
    },
  );
});
