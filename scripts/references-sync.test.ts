// What references-sync.ts does against a throwaway upstream served over file://, so `--depth` and the
// partial clone behave as they do against GitHub: a first run clones, a sparse row leaves its skipped
// paths out, a second run moves a clone to the new head, and a bad table or a foreign directory fails.

import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";

import { afterAll, describe, expect, it } from "vite-plus/test";

import { parseCatalog, parsePins, parseReferences, resolveRef } from "./references-sync.ts";

const SCRIPT = join(import.meta.dirname, "references-sync.ts");

const made: string[] = [];
afterAll(() => {
  for (const dir of made) {
    rmSync(dir, { recursive: true, force: true });
  }
});

/** A fresh directory by its real path — git reports real paths and macOS keeps $TMPDIR behind a symlink. */
function scratch(prefix: string): string {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), `references-sync-${prefix}-`)));
  made.push(dir);
  return dir;
}

/** The variables that tie git to one repository, as git itself lists them. */
const REPOSITORY_VARS = new Set(
  spawnSync("git", ["rev-parse", "--local-env-vars"], { encoding: "utf8" })
    .stdout.split("\n")
    .filter(Boolean),
);

/**
 * This environment without them. A hook exports GIT_DIR: inherited, it would aim the scratch
 * repositories' commits, and `git init`'s `core.bare=true`, at the repository the hook runs for.
 */
function scratchEnv(): NodeJS.ProcessEnv {
  return Object.fromEntries(
    Object.entries(process.env).filter(([name]) => !REPOSITORY_VARS.has(name)),
  );
}

function git(cwd: string, ...args: string[]): string {
  const result = spawnSync("git", ["-C", cwd, ...args], { encoding: "utf8", env: scratchEnv() });
  if (result.status !== 0) {
    throw new Error(`git ${args.join(" ")} in ${cwd}: ${result.stderr}`);
  }
  return result.stdout;
}

/** A commit under a fixed identity and never signed, whatever the machine's git config says. */
function commit(cwd: string, ...args: string[]): void {
  git(
    cwd,
    "-c",
    "user.email=t@example.com",
    "-c",
    "user.name=t",
    "-c",
    "commit.gpgsign=false",
    "commit",
    "-q",
    ...args,
  );
}

function initRepo(dir: string): string {
  git(dir, "init", "-q", "-b", "main");
  return dir;
}

function write(path: string, content: string): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content);
}

/**
 * An annotated tag, the kind a release carries, under the same fixed identity as `commit`: a tagger
 * is required, and a CI runner has none.
 */
function tag(cwd: string, name: string): void {
  git(
    cwd,
    "-c",
    "user.email=t@example.com",
    "-c",
    "user.name=t",
    "-c",
    "tag.gpgSign=false",
    "tag",
    "-a",
    name,
    "-m",
    name,
  );
}

function upstream(): { dir: string; url: string } {
  const dir = initRepo(scratch("upstream"));
  write(join(dir, "README.md"), "one\n");
  write(join(dir, "repos", "vendored.txt"), "heavy\n");
  git(dir, "add", ".");
  commit(dir, "-m", "one");
  return { dir, url: pathToFileURL(dir).href };
}

function router(rows: string[]): string {
  return [
    "# references/ — router",
    "",
    "## Repositories",
    "",
    "| dir | repository | ref | skip | what it is |",
    "| --- | --- | --- | --- | --- |",
    ...rows,
    "",
  ].join("\n");
}

function catalogYaml(catalog: Record<string, string>): string {
  return [
    "packages:",
    "  - packages/*",
    "",
    "catalog:",
    ...Object.entries(catalog).map(([name, version]) => `  ${name}: ${version}`),
    "",
  ].join("\n");
}

/**
 * A repo whose router lists `rows`, whose package.json pins `devDependencies` when given, and whose
 * pnpm-workspace.yaml lists `catalog` when given.
 */
function consumer(
  rows: string[],
  devDependencies?: Record<string, string>,
  catalog?: Record<string, string>,
): string {
  const dir = initRepo(scratch("consumer"));
  write(join(dir, "references", "AGENTS.md"), router(rows));
  if (devDependencies !== undefined) {
    write(join(dir, "package.json"), JSON.stringify({ devDependencies }));
  }
  if (catalog !== undefined) {
    write(join(dir, "pnpm-workspace.yaml"), catalogYaml(catalog));
  }
  return dir;
}

function sync(cwd: string, ...dirs: string[]): { status: number; stdout: string; stderr: string } {
  const result = spawnSync("node", [SCRIPT, ...dirs], { cwd, encoding: "utf8", env: scratchEnv() });
  return { status: result.status ?? -1, stdout: result.stdout, stderr: result.stderr };
}

/** A library repository with tags v1.0.0 and v2.0.0, and a commit past the last release. */
function library(): string {
  const lib = initRepo(scratch("library"));
  write(join(lib, "README.md"), "one\n");
  git(lib, "add", "README.md");
  commit(lib, "-m", "one");
  tag(lib, "v1.0.0");
  write(join(lib, "NEW.md"), "two\n");
  git(lib, "add", "NEW.md");
  commit(lib, "-m", "two");
  tag(lib, "v2.0.0");
  write(join(lib, "UNRELEASED.md"), "three\n");
  git(lib, "add", "UNRELEASED.md");
  commit(lib, "-m", "three");
  return lib;
}

describe("parseReferences", () => {
  it("reads the four cells and every backticked skip path", () => {
    const rows = parseReferences(
      router([
        "| `a` | `https://x/a` | `main` |  | A |",
        "| `b` | `https://x/b` | `dev` | `repos/` `dist/` | B |",
      ]),
    );
    expect(rows).toEqual([
      { dir: "a", repository: "https://x/a", ref: "main", skip: [] },
      { dir: "b", repository: "https://x/b", ref: "dev", skip: ["repos/", "dist/"] },
    ]);
  });

  it("refuses a table without the skip column and a skip path that leaves the clone", () => {
    const noSkip =
      "## Repositories\n\n| dir | repository | ref |\n| --- | --- | --- |\n| `a` | `u` | `main` |\n";
    expect(() => parseReferences(noSkip)).toThrow(/no "skip" column/);
    expect(() => parseReferences(router(["| `a` | `u` | `main` | `../x` | A |"]))).toThrow(
      /stay inside it/,
    );
  });
});

describe("parseCatalog", () => {
  it("reads the top-level catalog block, quoted names and an npm alias included", () => {
    const yaml = [
      "packages:",
      "  - packages/*",
      "",
      "# One bump moves both.",
      "catalog:",
      "  vite: npm:@voidzero-dev/vite-plus-core@1.3.0",
      "  # A comment inside the block.",
      '  "@scope/pkg": "2.0.0"',
      "  vite-plus: 1.3.0",
      "",
      "peerDependencyRules:",
      "  allowAny:",
      "    - vite",
      "",
    ].join("\n");
    expect(parseCatalog(yaml)).toEqual({
      vite: "npm:@voidzero-dev/vite-plus-core@1.3.0",
      "@scope/pkg": "2.0.0",
      "vite-plus": "1.3.0",
    });
  });

  it("lists nothing without a catalog block", () => {
    expect(parseCatalog("packages:\n  - packages/*\n")).toEqual({});
  });
});

describe("resolveRef", () => {
  const pins = parsePins(
    JSON.stringify({
      dependencies: { effect: "4.0.5" },
      devDependencies: { "vite-plus": "catalog:", loose: "^2.0.0", ranged: "catalog:" },
    }),
    { "vite-plus": "1.3.0", ranged: "^3.0.0" },
  );

  it("replaces each {package} with the version package.json pins, from either section or the catalog", () => {
    expect(resolveRef("v{vite-plus}", pins)).toBe("v1.3.0");
    expect(resolveRef("effect@{effect}", pins)).toBe("effect@4.0.5");
    expect(resolveRef("main", pins)).toBe("main");
  });

  it("refuses a package package.json does not depend on, and a range in either place", () => {
    expect(() => resolveRef("v{nope}", pins)).toThrow(
      /names nope, which package\.json does not depend on/,
    );
    expect(() => resolveRef("v{loose}", pins)).toThrow(
      /needs an exact version of loose, and its pin is \^2\.0\.0/,
    );
    expect(() => resolveRef("v{ranged}", pins)).toThrow(
      /needs an exact version of ranged, and its pin is \^3\.0\.0/,
    );
  });
});

describe("references:sync", () => {
  const source = upstream();
  const root = consumer([
    `| \`full\` | \`${source.url}\` | \`main\` |  | everything |`,
    `| \`slim\` | \`${source.url}\` | \`main\` | \`repos/\` | without the vendored tree |`,
  ]);

  it("clones every row, leaving a row's skipped paths out", () => {
    const first = sync(root);
    expect(first.status, first.stderr).toBe(0);
    expect(existsSync(join(root, "references", "full", "repos", "vendored.txt"))).toBe(true);
    expect(existsSync(join(root, "references", "slim", "README.md"))).toBe(true);
    expect(existsSync(join(root, "references", "slim", "repos"))).toBe(false);
    expect(
      git(join(root, "references", "full"), "rev-parse", "--is-shallow-repository").trim(),
    ).toBe("true");
  });

  it("moves only the named clone to the new head", () => {
    write(join(source.dir, "NEW.md"), "two\n");
    git(source.dir, "add", "NEW.md");
    commit(source.dir, "-m", "two");
    const second = sync(root, "slim");
    expect(second.status, second.stderr).toBe(0);
    expect(existsSync(join(root, "references", "slim", "NEW.md"))).toBe(true);
    expect(existsSync(join(root, "references", "full", "NEW.md"))).toBe(false);
    expect(
      existsSync(join(root, "references", "slim", "repos")),
      "the sparse checkout survives an update",
    ).toBe(false);
  });

  it("names a directory the table no longer lists and leaves it alone", () => {
    write(join(root, "references", "old", "x.txt"), "");
    const run = sync(root, "full");
    expect(run.status, run.stderr).toBe(0);
    expect(run.stdout).toMatch(/left alone: references\/old/);
    expect(existsSync(join(root, "references", "old", "x.txt"))).toBe(true);
  });

  it("exits 2 on a dir the table does not list", () => {
    const run = sync(root, "nope");
    expect(run.status).toBe(2);
    expect(run.stderr).toMatch(/not listed in references\/AGENTS\.md: nope/);
  });

  it("leaves alone the repository a git hook points GIT_DIR at", () => {
    // A hook run from a linked worktree, pre-push among them, exports GIT_DIR.
    const pushed = initRepo(scratch("pushed"));
    write(join(pushed, "README.md"), "mine\n");
    git(pushed, "add", ".");
    commit(pushed, "-m", "mine");
    const head = git(pushed, "rev-parse", "HEAD");
    const repo = consumer([`| \`full\` | \`${upstream().url}\` | \`main\` |  | everything |`]);
    const run = spawnSync("node", [SCRIPT], {
      cwd: repo,
      encoding: "utf8",
      env: { ...scratchEnv(), GIT_DIR: join(pushed, ".git") },
    });
    expect(run.status, run.stderr).toBe(0);
    expect(existsSync(join(repo, "references", "full", "README.md"))).toBe(true);
    expect(git(pushed, "rev-parse", "HEAD")).toBe(head);
    expect(git(pushed, "remote")).toBe("");
    expect(git(pushed, "config", "core.bare").trim()).toBe("false");
  });

  it("fails a row whose directory is not a clone of its repository, and still runs the others", () => {
    const other = consumer([
      `| \`taken\` | \`${source.url}\` | \`main\` |  | taken |`,
      `| \`fine\` | \`${source.url}\` | \`main\` |  | fine |`,
    ]);
    git(other, "clone", "-q", upstream().url, join(other, "references", "taken"));
    write(join(other, "references", "taken", "mine.txt"), "");
    const run = sync(other);
    expect(run.status).toBe(1);
    expect(run.stderr).toMatch(/references\/taken exists and is not a clone of/);
    expect(existsSync(join(other, "references", "fine", "README.md"))).toBe(true);
    expect(existsSync(join(other, "references", "taken", "mine.txt"))).toBe(true);
  });

  it("puts a library's clone at the tag of the version the catalog pins, and moves it with the pin", () => {
    const row = `| \`lib\` | \`${pathToFileURL(library()).href}\` | \`v{lib}\` |  | the library |`;
    const repo = consumer([row], { lib: "catalog:" }, { lib: "1.0.0" });
    const clone = join(repo, "references", "lib");

    const first = sync(repo);
    expect(first.status, first.stderr).toBe(0);
    expect(first.stdout).toMatch(/references\/lib .* v1\.0\.0$/m);
    expect(existsSync(join(clone, "README.md"))).toBe(true);
    expect(existsSync(join(clone, "NEW.md"))).toBe(false);

    write(join(repo, "pnpm-workspace.yaml"), catalogYaml({ lib: "2.0.0" }));
    const second = sync(repo);
    expect(second.status, second.stderr).toBe(0);
    expect(second.stdout).toMatch(/references\/lib .* v2\.0\.0$/m);
    expect(existsSync(join(clone, "NEW.md"))).toBe(true);
    expect(existsSync(join(clone, "UNRELEASED.md")), "a tag, not the branch's head").toBe(false);
  });

  it("fails a row whose package is missing or a range, and still syncs the others", () => {
    const repo = consumer(
      [
        `| \`missing\` | \`${source.url}\` | \`v{nope}\` |  | missing |`,
        `| \`ranged\` | \`${source.url}\` | \`v{lib}\` |  | ranged |`,
        `| \`fine\` | \`${source.url}\` | \`main\` |  | fine |`,
      ],
      { lib: "catalog:" },
      { lib: "^1.0.0" },
    );
    const run = sync(repo);
    expect(run.status).toBe(1);
    expect(run.stderr).toMatch(/references\/missing {2}FAILED {2}ref v\{nope\} names nope/);
    expect(run.stderr).toMatch(
      /references\/ranged {2}FAILED {2}ref v\{lib\} needs an exact version of lib/,
    );
    expect(existsSync(join(repo, "references", "fine", "README.md"))).toBe(true);
  });
});
