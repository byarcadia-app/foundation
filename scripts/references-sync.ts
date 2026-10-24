// Clones every repository the references/AGENTS.md table lists into references/<dir>, or moves a clone
// that is already there to its row's ref: a branch's head, or a tag. A `{package}` in the ref stands
// for the version package.json pins for that npm package, through the catalog in pnpm-workspace.yaml
// when it says `catalog:`, so a library's source sits at the version this repo installs. The clones
// are gitignored — only the router is tracked — so nothing this writes reaches a commit, and it may
// run on any branch. Each clone is shallow, and sparse when its row's `skip` cell names paths to
// leave out.

import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";

const ROUTER = "references/AGENTS.md";

const USAGE = `Usage: pnpm references:sync [dir...]

Clones every repository in the ${ROUTER} table into references/<dir>, or moves the clone already
there to its ref — a branch's head, or a tag, with {package} replaced by the version package.json
pins; only the given dirs when named. Shallow, and without the paths a row's skip cell names. Exit 1
when any repository fails, 2 on a bad table or argument.`;

export type Reference = { dir: string; repository: string; ref: string; skip: string[] };

/** Versions by package name: what package.json pins, or what a catalog lists. */
export type Pins = Record<string, string>;

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function fail(message: string, code: 1 | 2): never {
  console.error(`references:sync: ${message}`);
  process.exit(code);
}

/** The variables that tie git to one repository, as git itself lists them. */
const REPOSITORY_VARS = new Set(
  spawnSync("git", ["rev-parse", "--local-env-vars"], { encoding: "utf8" })
    .stdout.split("\n")
    .filter(Boolean),
);

function git(args: string[], cwd?: string): { ok: boolean; out: string; err: string } {
  // Each call finds its repository from `cwd`: the GIT_DIR a git hook exports would aim it at the
  // hook's repository. A missing credential fails the fetch instead of waiting on a prompt nobody sees.
  const env = Object.fromEntries(
    Object.entries(process.env).filter(([name]) => !REPOSITORY_VARS.has(name)),
  );
  const result = spawnSync("git", args, {
    cwd,
    encoding: "utf8",
    env: { ...env, GIT_TERMINAL_PROMPT: "0" },
  });
  return { ok: result.status === 0, out: result.stdout.trim(), err: result.stderr.trim() };
}

function cells(line: string): string[] {
  return line.trim().replace(/^\|/, "").replace(/\|$/, "").split("|");
}

function unquote(cell: string): string {
  return cell.trim().replace(/^`(.*)`$/, "$1");
}

/** The skip cell: every backticked path in it; empty, `—` or `-` is none. */
function skipPaths(cell: string): string[] {
  const paths = [...cell.matchAll(/`([^`]+)`/g)].map((match) => match[1] ?? "");
  for (const path of paths) {
    if (path.startsWith("/") || path.split("/").includes("..")) {
      throw new Error(`skip path "${path}" must be relative to the clone and stay inside it`);
    }
  }
  return paths;
}

export function parseReferences(markdown: string): Reference[] {
  const lines = markdown.split(/\r?\n/);
  const start = lines.indexOf("## Repositories");
  if (start === -1) {
    throw new Error('no "## Repositories" section');
  }

  const table: string[][] = [];
  for (const line of lines.slice(start + 1)) {
    if (line.trim().startsWith("|")) {
      table.push(cells(line));
    } else if (table.length > 0 || line.startsWith("## ")) {
      break;
    }
  }

  const [header, separator, ...rows] = table;
  if (
    header === undefined ||
    separator === undefined ||
    !separator.every((cell) => /^\s*:?-+:?\s*$/.test(cell))
  ) {
    throw new Error("the Repositories table needs a header row and a separator row");
  }
  const names = header.map(unquote);
  const column = (name: string): number => {
    const index = names.indexOf(name);
    if (index === -1) {
      throw new Error(`the Repositories table has no "${name}" column`);
    }
    return index;
  };
  const [dirAt, repositoryAt, refAt, skipAt] = [
    column("dir"),
    column("repository"),
    column("ref"),
    column("skip"),
  ];

  return rows.map((row, index) => {
    const [dir, repository, ref] = [dirAt, repositoryAt, refAt].map((at) => unquote(row[at] ?? ""));
    if (
      dir === undefined ||
      !/^[\w.-]+$/.test(dir) ||
      repository === undefined ||
      repository === "" ||
      !ref
    ) {
      throw new Error(`row ${index + 1} needs a single-directory dir, a repository and a ref`);
    }
    return { dir, repository, ref, skip: skipPaths(row[skipAt] ?? "") };
  });
}

/**
 * The default catalog in pnpm-workspace.yaml's text: each `name: version` line of its top-level
 * `catalog:` block. Without the block, it is empty.
 */
export function parseCatalog(yaml: string): Pins {
  const lines = yaml.split(/\r?\n/);
  const start = lines.indexOf("catalog:");
  const catalog: Pins = {};
  if (start === -1) {
    return catalog;
  }
  for (const line of lines.slice(start + 1)) {
    if (line.trim() === "" || line.trim().startsWith("#")) {
      continue;
    }
    const entry = /^\s+(["']?)([^"'\s:]+)\1:\s*(["']?)([^"'\s#]+)\3\s*(?:#.*)?$/.exec(line);
    if (entry === null) {
      break;
    }
    catalog[entry[2] ?? ""] = entry[4] ?? "";
  }
  return catalog;
}

/**
 * The pins in a package.json's text, a `catalog:` one replaced by what `catalog` lists for it; a
 * missing or malformed section pins nothing.
 */
export function parsePins(json: string, catalog: Pins): Pins {
  const manifest: unknown = JSON.parse(json);
  const pins: Pins = {};
  if (typeof manifest !== "object" || manifest === null) {
    return pins;
  }
  for (const key of ["dependencies", "devDependencies"]) {
    const section: unknown = key in manifest ? Reflect.get(manifest, key) : undefined;
    if (typeof section !== "object" || section === null) {
      continue;
    }
    for (const [name, version] of Object.entries(section)) {
      if (typeof version === "string") {
        pins[name] = version === "catalog:" ? (catalog[name] ?? version) : version;
      }
    }
  }
  return pins;
}

/** `ref` with each `{package}` replaced by the exact version `pins` holds for it. */
export function resolveRef(ref: string, pins: Pins): string {
  return ref.replaceAll(/\{([^{}]+)\}/g, (_, name: string) => {
    const version = pins[name];
    if (version === undefined) {
      throw new Error(`ref ${ref} names ${name}, which package.json does not depend on`);
    }
    if (!/^\d+\.\d+\.\d+(?:-[\w.]+)?$/.test(version)) {
      throw new Error(
        `ref ${ref} needs an exact version of ${name}, and its pin is ${version} (ADR 0004)`,
      );
    }
    return version;
  });
}

/** Runs one git step of a sync, `config` ahead of it; throws with git's error when it fails. */
function step(args: string[], cwd?: string, config: string[] = []): void {
  const result = git([...config, ...args], cwd);
  if (!result.ok) {
    throw new Error(`git ${args.join(" ")}: ${result.err}`);
  }
}

/** A GitHub repository fetches with the GitHub CLI's credentials, so a private one clones too. */
function credentials(repository: string): string[] {
  return repository.startsWith("https://github.com/")
    ? ["-c", "credential.helper=", "-c", "credential.helper=!gh auth git-credential"]
    : [];
}

/** Clones or updates one reference at `ref`, already resolved; the reason it failed, or undefined. */
function sync(root: string, reference: Reference, ref: string): string | undefined {
  const { dir, repository, skip } = reference;
  const target = join(root, "references", dir);
  // Each step that can fetch carries the credentials: a partial clone's sparse-checkout and checkout
  // fetch the blobs they need.
  const fetching = (args: string[]): void => {
    step(args, target, credentials(repository));
  };
  try {
    if (existsSync(target)) {
      const origin = git(["remote", "get-url", "origin"], target);
      if (!existsSync(join(target, ".git")) || !origin.ok || origin.out !== repository) {
        return `references/${dir} exists and is not a clone of ${repository}; move it aside and run again`;
      }
    } else {
      // An empty repository, so the one fetch below brings only the ref, a branch or a tag alike.
      step(["init", "--quiet", target]);
      step(["remote", "add", "origin", repository], target);
    }
    if (skip.length > 0) {
      fetching(["sparse-checkout", "set", "--no-cone", "/*", ...skip.map((path) => `!/${path}`)]);
    } else {
      fetching(["sparse-checkout", "disable"]);
    }
    fetching(["fetch", "--quiet", "--depth", "1", "--filter=blob:none", "origin", ref]);
    // Detached at what was fetched: a local edit the update would overwrite fails the row instead.
    fetching(["checkout", "--quiet", "--detach", "FETCH_HEAD"]);
  } catch (error) {
    return messageOf(error);
  }
  return undefined;
}

function parseCli(argv: string[]): { help: boolean; dirs: string[] } {
  try {
    const { values, positionals } = parseArgs({
      args: argv,
      allowPositionals: true,
      options: { help: { type: "boolean", short: "h" } },
    });
    return { help: values.help === true, dirs: positionals };
  } catch (error) {
    return fail(`${messageOf(error)}\n\n${USAGE}`, 2);
  }
}

function readIfThere(path: string): string | undefined {
  return existsSync(path) ? readFileSync(path, "utf8") : undefined;
}

function main(argv: string[]): void {
  const cli = parseCli(argv);
  if (cli.help) {
    console.log(USAGE);
    return;
  }

  const toplevel = git(["rev-parse", "--show-toplevel"]);
  if (!toplevel.ok) {
    fail(`not inside a git repository: ${toplevel.err}`, 2);
  }
  const root = toplevel.out;
  let references: Reference[];
  try {
    references = parseReferences(readFileSync(join(root, ROUTER), "utf8"));
  } catch (error) {
    fail(`${ROUTER}: ${messageOf(error)}`, 2);
  }

  const unknown = cli.dirs.filter((dir) => !references.some((reference) => reference.dir === dir));
  if (unknown.length > 0) {
    fail(`not listed in ${ROUTER}: ${unknown.join(", ")}`, 2);
  }
  const selected =
    cli.dirs.length === 0
      ? references
      : references.filter((reference) => cli.dirs.includes(reference.dir));

  const workspace = readIfThere(join(root, "pnpm-workspace.yaml"));
  const manifest = readIfThere(join(root, "package.json"));
  let pins: Pins = {};
  try {
    pins =
      manifest === undefined
        ? {}
        : parsePins(manifest, workspace === undefined ? {} : parseCatalog(workspace));
  } catch (error) {
    fail(`package.json: ${messageOf(error)}`, 2);
  }

  const failures: string[] = [];
  for (const reference of selected) {
    let ref = reference.ref;
    let problem: string | undefined;
    try {
      ref = resolveRef(reference.ref, pins);
      problem = sync(root, reference, ref);
    } catch (error) {
      problem = messageOf(error);
    }
    if (problem === undefined) {
      const head = git(
        ["rev-parse", "--short", "HEAD"],
        join(root, "references", reference.dir),
      ).out;
      console.log(`references/${reference.dir}  ${head}  ${reference.repository} ${ref}`);
    } else {
      failures.push(problem);
      console.error(`references/${reference.dir}  FAILED  ${problem}`);
    }
  }

  const listed = new Set(references.map((reference) => reference.dir));
  const stray = readdirSync(join(root, "references"), { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !listed.has(entry.name))
    .map((entry) => entry.name);
  if (stray.length > 0) {
    console.log(
      `Not listed in ${ROUTER}, left alone: ${stray.map((dir) => `references/${dir}`).join(", ")}`,
    );
  }
  if (failures.length > 0) {
    process.exit(1);
  }
}

if (import.meta.main) {
  main(process.argv.slice(2));
}
