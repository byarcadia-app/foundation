// Holds `asc.ts` to runners the tests answer by hand, in process: the reply, the exit code and the
// version are typed answers. The binary on PATH is spawned only to see it start, or fail to.

import assert from "node:assert/strict";
import { chmodSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterAll, beforeAll, describe, it, onTestFinished } from "vite-plus/test";
import { z } from "zod";

import { type Asc, ASC_VERSION, AscError, ascWith, type Exit, spawnAsc } from "./asc.ts";

const exit = (status: number, stdout = "", stderr = ""): Exit => ({ status, stdout, stderr });
const prints = (reply: { data: string | string[] }): Exit => exit(0, `${JSON.stringify(reply)}\n`);

describe("spawnAsc", () => {
  const dir = mkdtempSync(join(tmpdir(), "asc-"));
  const path = process.env.PATH;

  /** Puts an `asc` on PATH that runs `body` as a shell script. */
  function fakeAsc(body: string): void {
    writeFileSync(join(dir, "asc"), `#!/bin/sh\n${body}\n`);
    chmodSync(join(dir, "asc"), 0o755);
  }

  beforeAll(() => {
    process.env.PATH = `${dir}:${path}`;
  });
  afterAll(() => {
    process.env.PATH = path;
    rmSync(dir, { recursive: true, force: true });
  });

  it("says how to install asc when it is not on PATH", () => {
    process.env.PATH = join(dir, "nowhere");
    onTestFinished(() => {
      process.env.PATH = `${dir}:${path}`;
    });
    assert.throws(() => spawnAsc(["apps", "list"]), {
      message: "asc could not start (ENOENT); install it: brew install asc",
    });
  });
  it("runs in the directory it is given, and hands back how asc ended", () => {
    fakeAsc(`pwd -P\necho "noted" >&2\nexit 3`);
    assert.deepEqual(spawnAsc(["apps", "list"], tmpdir()), {
      status: 3,
      stdout: `${realpathSync(tmpdir())}\n`,
      stderr: "noted\n",
    });
  });
});

type Call = { args: string[]; cwd: string | undefined };

/** An `asc` whose every call ends as `reply`, each call's args and directory kept. */
function answering(reply: Exit): { asc: Asc; calls: Call[] } {
  const calls: Call[] = [];
  const asc = ascWith((args, cwd) => {
    calls.push({ args, cwd });
    return reply;
  });
  return { asc, calls };
}

describe("ascWith", () => {
  describe("json", () => {
    it("asks for JSON in the directory it is given, and parses the reply through the schema", () => {
      const { asc, calls } = answering(prints({ data: ["x"] }));
      assert.deepEqual(
        asc.json(["apps", "list"], z.object({ data: z.array(z.string()) }), "/tmp"),
        { data: ["x"] },
      );
      assert.deepEqual(calls, [{ args: ["apps", "list", "--output", "json"], cwd: "/tmp" }]);
    });
    it("throws an AscError, which a script tells apart from its own bugs, naming the command, its exit code and its stderr", () => {
      const { asc } = answering(exit(3, "", "boom\n"));
      assert.throws(() => asc.json(["apps", "list"], z.object({})), AscError);
      assert.throws(() => asc.json(["apps", "list"], z.object({})), {
        message: "`asc apps list --output json` exited 3: boom",
      });
    });
    it("refuses a reply that is not JSON as an AscError, naming the command", () => {
      const { asc } = answering(exit(0, "Usage: asc apps list\n"));
      assert.throws(() => asc.json(["apps", "list"], z.object({})), AscError);
      assert.throws(() => asc.json(["apps", "list"], z.object({})), {
        message: /^`asc apps list` answered what is not JSON: /,
      });
    });
    it("refuses a reply of another shape, naming the command", () => {
      const { asc } = answering(prints({ data: "x" }));
      assert.throws(() => asc.json(["apps", "list"], z.object({ data: z.array(z.string()) })), {
        message:
          /^`asc apps list` answered an unexpected shape: .*expected array, received string/s,
      });
    });
  });

  describe("report", () => {
    const report = z.object({ valid: z.boolean() });
    it("reads the report a command prints when it exits 1 on what it found", () => {
      const { asc, calls } = answering(exit(1, '{"valid":false}\n', "Error: found 1 error(s)\n"));
      assert.deepEqual(asc.report(["metadata", "validate"], report), { valid: false });
      assert.deepEqual(calls, [
        { args: ["metadata", "validate", "--output", "json"], cwd: undefined },
      ]);
    });
    it("still fails on exit 1 without a report", () => {
      const { asc } = answering(exit(1, "", "boom\n"));
      assert.throws(() => asc.report(["metadata", "validate"], report), {
        message: "`asc metadata validate --output json` exited 1: boom",
      });
    });
    it("still fails on exit 1 with text that is not its report, keeping its stderr", () => {
      const { asc } = answering(exit(1, "Usage: asc metadata validate\n", "boom\n"));
      assert.throws(() => asc.report(["metadata", "validate"], report), {
        message: "`asc metadata validate --output json` exited 1: boom",
      });
    });
    it("still fails on any other exit code", () => {
      const { asc } = answering(exit(2, '{"valid":false}\n', "boom\n"));
      assert.throws(() => asc.report(["metadata", "validate"], report), {
        message: "`asc metadata validate --output json` exited 2: boom",
      });
    });
  });

  describe("requirePinned", () => {
    it("passes the pinned version", () => {
      const { asc, calls } = answering(
        exit(0, `${ASC_VERSION} (commit: unknown, date: unknown)\n`),
      );
      assert.doesNotThrow(() => asc.requirePinned());
      assert.deepEqual(calls, [{ args: ["--version"], cwd: undefined }]);
    });
    it("refuses another version, saying what to bump", () => {
      const { asc } = answering(exit(0, "5.0.0 (commit: unknown, date: unknown)\n"));
      assert.throws(() => asc.requirePinned(), {
        message: `asc 5.0.0 found, this script is pinned to ${ASC_VERSION}; read its release notes, then bump ASC_VERSION`,
      });
    });
  });
});
