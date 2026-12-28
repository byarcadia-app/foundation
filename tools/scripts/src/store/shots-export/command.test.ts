// Holds `store shots-export` to the refusals that need no browser: a flag it does not take, and a
// Canvas runtime cache that is missing or holds another runtime than its `list_files` reply names.

import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { afterEach, describe, it } from "vite-plus/test";

import { removeTemporary, temporaryDirectory, write } from "#test/store/example-app.ts";
import { inProcess, type Run } from "#test/store/test-tools.ts";

import { main } from "./command.ts";

afterEach(removeTemporary);

/** A made-up runtime; the reply's `of_type` line gives its length in bytes. */
const RUNTIME = "// runtime\n";

/** What a test's saved `list_files` reply holds. */
type SavedReply = {
  files: { path: string; sha256: string }[];
  of_type_paths_and_bytes?: string;
};

/** The command on an app whose cache holds `reply` and `RUNTIME`, with a Board the Canvas lacks. */
function exportWith(reply: SavedReply): Promise<Run> {
  const root = temporaryDirectory();
  write(join(root, ".cache/canvas/files.json"), JSON.stringify(reply));
  write(join(root, ".cache/canvas/artifact-type/dc-runtime.js"), RUNTIME);
  write(join(root, "docs/design/boards/store/Shots.dc.html"), "<x-dc></x-dc>\n");
  return inProcess("store shots-export", () => main([], root));
}

describe("main", () => {
  // The Board check comes after the runtime's, so its refusal shows that the runtime passed.
  const PAST_THE_RUNTIME = /store\/Shots\.dc\.html: not on the Canvas/;

  it.skipIf(process.platform !== "darwin")(
    "takes the runtime of the byte count a reply gives for it",
    async () => {
      const result = await exportWith({
        files: [],
        of_type_paths_and_bytes: `artifact-type/app.js 9\nartifact-type/dc-runtime.js ${RUNTIME.length}`,
      });
      assert.match(result.stderr, PAST_THE_RUNTIME);
    },
  );
  it.skipIf(process.platform !== "darwin")(
    "takes the runtime of the sha256 an older reply gives for it",
    async () => {
      const result = await exportWith({
        files: [
          {
            path: "artifact-type/dc-runtime.js",
            sha256: createHash("sha256").update(RUNTIME).digest("hex"),
          },
        ],
      });
      assert.match(result.stderr, PAST_THE_RUNTIME);
    },
  );
  it.skipIf(process.platform !== "darwin")("refuses a runtime of another size", async () => {
    const result = await exportWith({
      files: [],
      of_type_paths_and_bytes: "artifact-type/dc-runtime.js 233422",
    });
    assert.equal(result.status, 1);
    assert.match(
      result.stderr,
      /artifact-type\/dc-runtime\.js is 11 bytes, not the 233422 files\.json lists: see .+#the-runtime-cache/,
    );
  });
  it.skipIf(process.platform !== "darwin")(
    "says so when the reply does not name the runtime",
    async () => {
      const result = await exportWith({
        files: [],
        of_type_paths_and_bytes: "artifact-type/app.js 11",
      });
      assert.equal(result.status, 1);
      assert.match(result.stderr, /artifact-type\/dc-runtime\.js is not named in files\.json: see/);
    },
  );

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
      // The one doc every app holds is the README the Tool installs.
      assert.match(
        result.stderr,
        /see node_modules\/@byarcadia-app\/scripts\/README\.md#the-runtime-cache/,
      );
      const readme = readFileSync(new URL("../../../README.md", import.meta.url), "utf8");
      assert.match(readme, /^#### The runtime cache$/m);
    },
  );
});
