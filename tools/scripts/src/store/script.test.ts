// Holds what every store script shares to repositories made in a temporary directory: a path as a person
// reads it, and git's view of the uncommitted edits under a path.

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

import { afterAll, describe, it } from "vite-plus/test";

import { AscError } from "./asc.ts";
import { Refusal, repositoryRoot, runScript, shownPath, uncommittedEdits } from "./script.ts";

const made: string[] = [];
afterAll(() => {
  for (const dir of made) {
    rmSync(dir, { recursive: true, force: true });
  }
});

/** A fresh directory by its real path — git reports real paths and macOS keeps $TMPDIR behind a symlink. */
function scratch(prefix: string): string {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), `script-${prefix}-`)));
  made.push(dir);
  return dir;
}

// A hook exports GIT_DIR; inherited, it would aim the scratch repository's git at the hook's.
const REPOSITORY_VARS = new Set(
  spawnSync("git", ["rev-parse", "--local-env-vars"], { encoding: "utf8" })
    .stdout.split("\n")
    .filter(Boolean),
);
const scratchEnv = { ...process.env };
for (const name of REPOSITORY_VARS) {
  delete scratchEnv[name];
}

function git(cwd: string, ...args: string[]): void {
  const result = spawnSync("git", ["-C", cwd, ...args], { encoding: "utf8", env: scratchEnv });
  if (result.status !== 0) {
    throw new Error(`git ${args.join(" ")} in ${cwd}: ${result.stderr}`);
  }
}

function write(path: string, content: string): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content);
}

/** A repository with `files` committed. */
function repo(files: Record<string, string>): string {
  const root = scratch("repo");
  git(root, "init", "-q", "-b", "main");
  for (const [path, content] of Object.entries(files)) {
    write(join(root, path), content);
  }
  git(root, "add", ".");
  git(
    root,
    "-c",
    "user.email=t@example.com",
    "-c",
    "user.name=t",
    "-c",
    "commit.gpgsign=false",
    "commit",
    "-qm",
    "one",
  );
  return root;
}

describe("shownPath", () => {
  it("shows a path inside the repo relative to it", () => {
    const root = scratch("root");
    assert.equal(shownPath(root, join(root, "store", "catalog.json")), "store/catalog.json");
  });
  it("shows a path outside the repo whole", () => {
    const outside = scratch("outside");
    assert.equal(
      shownPath(scratch("root"), join(outside, "catalog.json")),
      join(outside, "catalog.json"),
    );
  });
});

describe("repositoryRoot", () => {
  it("is the git top level of a directory inside the repository", () => {
    const root = repo({ "store/listing/blocked-terms.txt": "cbt\n" });
    assert.equal(repositoryRoot(join(root, "store", "listing")), root);
  });
  it("refuses a directory that is in no repository", () => {
    assert.throws(
      () => repositoryRoot(scratch("not-a-repo")),
      (error: Error) =>
        error instanceof Refusal && error.message.includes("is in no git repository"),
    );
  });
});

/** `main` run as `store example`, its stderr caught. */
async function ran(main: () => Promise<void>): Promise<{ code: 0 | 1; stderr: string[] }> {
  const stderr: string[] = [];
  const { error } = console;
  console.error = (...args: unknown[]) => {
    stderr.push(args.join(" "));
  };
  try {
    return { code: await runScript("store example", main), stderr };
  } finally {
    console.error = error;
  }
}

describe("runScript", () => {
  it("is exit 0 when main returns", async () => {
    assert.deepEqual(await ran(() => Promise.resolve()), { code: 0, stderr: [] });
  });
  it("prints a Refusal as the script's line and is exit 1", async () => {
    assert.deepEqual(
      await ran(() => Promise.reject(new Refusal("no version of the app is editable"))),
      {
        code: 1,
        stderr: ["store example — no version of the app is editable"],
      },
    );
  });
  it("prints an AscError the same way", async () => {
    assert.deepEqual(
      await ran(() => Promise.reject(new AscError("`asc apps list` exited 1: boom"))),
      {
        code: 1,
        stderr: ["store example — `asc apps list` exited 1: boom"],
      },
    );
  });
  it("throws any other error, a bug, with its stack", async () => {
    await assert.rejects(
      ran(() => Promise.reject(new TypeError("x is not a function"))),
      TypeError,
    );
  });
});

describe("uncommittedEdits", () => {
  it("lists an edited and an untracked file under the paths, and leaves the files beside them out", () => {
    const root = repo({
      "listing/version/2.1.4/en-US.json": "{}\n",
      "listing/blocked-terms.txt": "cbt\n",
    });
    writeFileSync(join(root, "listing", "version", "2.1.4", "en-US.json"), '{"name":"mine"}\n');
    write(join(root, "listing", "app-info", "en-US.json"), "{}\n");
    writeFileSync(join(root, "listing", "blocked-terms.txt"), "cbt\nnawyk\n");
    const listing = join(root, "listing");
    assert.deepEqual(
      uncommittedEdits(
        listing,
        [join(listing, "app-info"), join(listing, "version")],
        "listing",
      ).toSorted(),
      [" M listing/version/2.1.4/en-US.json", "?? listing/app-info/en-US.json"],
    );
  });
  it("lists nothing in a clean repository", () => {
    const root = repo({ "store/copy.js": "x\n" });
    assert.deepEqual(uncommittedEdits(root, ["store"], "store"), []);
  });
  it("runs git from the closest directory that exists, before a first pull creates the path", () => {
    const root = repo({ "README.md": "" });
    const listing = join(root, "store", "listing");
    assert.deepEqual(uncommittedEdits(listing, [join(listing, "version")], "store/listing"), []);
  });
  it("reads the repository it is given even when GIT_DIR names another, as a git hook sets it", () => {
    const root = repo({ "store/copy.js": "x\n" });
    const other = repo({ "README.md": "" });
    writeFileSync(join(root, "store", "copy.js"), "y\n");
    process.env.GIT_DIR = join(other, ".git");
    try {
      assert.deepEqual(uncommittedEdits(root, ["store"], "store"), [" M store/copy.js"]);
    } finally {
      delete process.env.GIT_DIR;
    }
  });
  it("refuses a directory that is not a repository, naming the paths", () => {
    assert.throws(
      () => uncommittedEdits(scratch("not-a-repo"), ["store"], "example/store"),
      (error: Error) => {
        assert.ok(error instanceof Refusal);
        assert.match(
          error.message,
          /^cannot tell whether example\/store holds uncommitted edits: /,
        );
        return true;
      },
    );
  });
});
