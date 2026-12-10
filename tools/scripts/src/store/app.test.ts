// Holds `app.ts` to an `eas.json` typed by hand, in a temporary directory.

import assert from "node:assert/strict";
import { join } from "node:path";

import { afterAll, describe, it } from "vite-plus/test";

import { removeTemporary, temporaryDirectory, write, writeEas } from "#test/store/example-app.ts";

import { appIdOf } from "./app.ts";

afterAll(removeTemporary);

describe("appIdOf", () => {
  it("takes the id --app names before eas.json", () => {
    assert.equal(appIdOf("1234567890", "/nowhere"), "1234567890");
  });
  it("reads the id eas submit names", () => {
    assert.equal(appIdOf(undefined, writeEas("1234567890")), "1234567890");
  });
  it("refuses an --app that is not numeric", () => {
    assert.throws(() => appIdOf("abc", "/nowhere"), /numeric App Store Connect id/);
  });
  it("refuses a missing eas.json, saying to pass --app", () => {
    assert.throws(() => appIdOf(undefined, temporaryDirectory()), /is missing; pass --app <id>/);
  });
  it("refuses an eas.json that is not JSON", () => {
    const root = temporaryDirectory();
    write(join(root, "eas.json"), "{");
    assert.throws(() => appIdOf(undefined, root), /is not JSON/);
  });
  it("refuses an eas.json without the id", () => {
    const root = temporaryDirectory();
    write(join(root, "eas.json"), "{}");
    assert.throws(() => appIdOf(undefined, root), /holds no submit\.production\.ios\.ascAppId/);
  });
});
