// Holds the `./store/testing` subpath to what an app's tests use: the fake `asc` answers by hand and
// never runs the real one.

import assert from "node:assert/strict";

import { describe, it } from "vite-plus/test";
import * as z from "zod/mini";

import * as testing from "./testing.ts";
import { exited, fakeAsc, flagOf } from "./testing.ts";

describe("the ./store/testing subpath", () => {
  it("exports the fake asc and its helpers", () => {
    assert.deepEqual(Object.keys(testing).toSorted(), ["exited", "fakeAsc", "flagOf"]);
  });
});

describe("exited", () => {
  it("types how a call ended, with an empty stdout and stderr by default", () => {
    assert.deepEqual(exited(3), { status: 3, stdout: "", stderr: "" });
    assert.deepEqual(exited(1, "out", "err"), { status: 1, stdout: "out", stderr: "err" });
  });
});

describe("flagOf", () => {
  it("gives the value after a flag, and undefined without it", () => {
    assert.equal(flagOf(["apps", "--app", "42"], "--app"), "42");
    assert.equal(flagOf(["apps"], "--app"), undefined);
  });
});

describe("fakeAsc", () => {
  const schema = z.object({ data: z.string() });
  it("answers --version as the pinned asc by itself and logs each call", () => {
    const { asc, calls } = fakeAsc(() => undefined);
    asc.requirePinned();
    assert.deepEqual(calls, ["--version"]);
  });
  it("replies in JSON to what the answer gives, and hands it the arguments and the directory", () => {
    const { asc, calls } = fakeAsc((call, { args, cwd }) => ({
      data: `${call}|${flagOf(args, "--app")}|${cwd}`,
    }));
    assert.deepEqual(asc.json(["apps", "get", "--app", "42"], schema, "/here"), {
      data: "apps get --app 42 --output json|42|/here",
    });
    assert.deepEqual(calls, ["apps get --app 42 --output json"]);
  });
  it("replies in JSON to an object that only looks like an exited", () => {
    const { asc } = fakeAsc(() => ({ status: "ok", stdout: "", stderr: "", data: "x" }));
    assert.deepEqual(asc.json(["apps"], z.object({ data: z.string() })), { data: "x" });
  });
  it("passes an exited on as it is, and exits 64 on no answer", () => {
    const failing = fakeAsc(() => exited(1, "", "boom"));
    assert.throws(() => failing.asc.json(["apps"], schema), { message: /exited 1: boom/ });
    const silent = fakeAsc(() => undefined);
    assert.throws(() => silent.asc.json(["apps"], schema), { message: /exited 64/ });
  });
});
