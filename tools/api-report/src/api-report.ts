import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { isDeepStrictEqual } from "node:util";

import * as z from "zod/mini";

import { unitsReleasedSince } from "./changesets.ts";
import { filesIn, sameFiles } from "./files.ts";
import { filesAt } from "./git.ts";
import type { Checkout } from "./git.ts";

/** The directory beside a unit's `package.json` that holds its report. */
const reportDir = "api-report";

/** The directories whose subdirectories are the workspace's Packages and Tools. */
const unitRoots = ["packages", "tools"];

export type Problem = {
  unit: string;
  reason: "stale" | "stray" | "unbuilt" | "no-changeset" | "peers-no-changeset";
};

/** The peers a unit asks a Consumer App for; compared whole, so their shape is never read. */
type Peers = {
  peerDependencies?: unknown;
  peerDependenciesMeta?: unknown;
};

const manifestSchema = z.object({
  name: z.string(),
  private: z.optional(z.boolean()),
  scripts: z.optional(z.object({ build: z.optional(z.string()) })),
  peerDependencies: z.optional(z.unknown()),
  peerDependenciesMeta: z.optional(z.unknown()),
});

type Manifest = z.infer<typeof manifestSchema>;

type Unit = {
  name: string;
  /** Not private, so a changeset releases it to npm. */
  public: boolean;
  /** Public, with a build that emits declarations: only such a unit keeps a report. */
  reported: boolean;
  dir: string;
  peers: Peers;
};

function isPublic(manifest: Manifest): boolean {
  return manifest.private !== true;
}

/** Whether a unit's manifest makes it keep a report. */
function isReported(manifest: Manifest): boolean {
  return isPublic(manifest) && manifest.scripts?.build !== undefined;
}

function peers(manifest: Manifest | undefined): Peers {
  return {
    peerDependencies: manifest?.peerDependencies,
    peerDependenciesMeta: manifest?.peerDependenciesMeta,
  };
}

function parseManifest(path: string, content: string): Manifest {
  const parsed = manifestSchema.safeParse(JSON.parse(content));
  if (!parsed.success) {
    throw new Error(`${path} is malformed:\n${z.prettifyError(parsed.error)}`);
  }
  return parsed.data;
}

function units(root: string): Unit[] {
  return unitRoots.flatMap((unitRoot) => {
    const parent = join(root, unitRoot);
    if (!existsSync(parent)) {
      return [];
    }
    return readdirSync(parent, { withFileTypes: true })
      .filter(
        (entry) => entry.isDirectory() && existsSync(join(parent, entry.name, "package.json")),
      )
      .map((entry) => {
        const dir = join(unitRoot, entry.name);
        const path = join(root, dir, "package.json");
        const manifest = parseManifest(path, readFileSync(path, "utf8"));
        return {
          name: manifest.name,
          public: isPublic(manifest),
          reported: isReported(manifest),
          dir,
          peers: peers(manifest),
        };
      });
  });
}

/** The unit's manifest at commit `base`. */
function manifestAt(at: Checkout, unit: Unit): Manifest | undefined {
  const path = "package.json";
  const content = filesAt(at, unit.dir, (file) => file === path).get(path);
  return content === undefined
    ? undefined
    : parseManifest(`${at.base}:${unit.dir}/${path}`, content);
}

/** Whether the unit kept a report at commit `base` by its manifest, so it predates the reports. */
function wasReportedAt(at: Checkout, unit: Unit): boolean {
  const manifest = manifestAt(at, unit);
  return manifest !== undefined && isReported(manifest);
}

/** ESM only (ADR 0001), so the build emits `.d.ts` and nothing else. */
function isDeclaration(path: string): boolean {
  return path.endsWith(".d.ts");
}

function declarations(root: string, unit: Unit): Map<string, string> {
  return filesIn(join(root, unit.dir, "dist"), isDeclaration);
}

/**
 * The declarations without the bundler's `//#region` comments, which name source files, not
 * exports: a split file, or a bundler that stops writing them, changes no API.
 */
function apiOf(files: Map<string, string>): Map<string, string> {
  const region = /^\/\/#(?:end)?region\b/;
  return new Map(
    [...files].map(([path, content]) => [
      path,
      content
        .split("\n")
        .filter((line) => !region.test(line))
        .join("\n")
        .trimEnd(),
    ]),
  );
}

/**
 * A reported unit's report must be what its build emits; one that differs from its report at
 * `base`, or is a new unit's first, needs a changeset since then. Any other unit keeps none.
 */
function reportProblems(at: Checkout, unit: Unit, released: Set<string>): Problem[] {
  const { root } = at;
  const committed = filesIn(join(root, unit.dir, reportDir), isDeclaration);
  if (!unit.reported) {
    return committed.size > 0 ? [{ unit: unit.name, reason: "stray" }] : [];
  }
  const built = declarations(root, unit);
  if (built.size === 0) {
    return [{ unit: unit.name, reason: "unbuilt" }];
  }
  const atBase = filesAt(at, join(unit.dir, reportDir), isDeclaration);
  const problems: Problem[] = [];
  if (!sameFiles(built, committed)) {
    problems.push({ unit: unit.name, reason: "stale" });
  }
  const changed =
    atBase.size > 0 ? !sameFiles(apiOf(built), apiOf(atBase)) : !wasReportedAt(at, unit);
  if (changed && !released.has(unit.name)) {
    problems.push({ unit: unit.name, reason: "no-changeset" });
  }
  return problems;
}

/** A public unit whose peers differ from its manifest at `base` needs a changeset since then. */
function peerProblems(at: Checkout, unit: Unit, released: Set<string>): Problem[] {
  if (!unit.public) {
    return [];
  }
  const moved = !isDeepStrictEqual(unit.peers, peers(manifestAt(at, unit)));
  return moved && !released.has(unit.name)
    ? [{ unit: unit.name, reason: "peers-no-changeset" }]
    : [];
}

export function checkApiReports(root: string, base: string): Problem[] {
  const released = unitsReleasedSince(root, base);
  const at = { root, base };
  return units(root).flatMap((unit) => [
    ...reportProblems(at, unit, released),
    ...peerProblems(at, unit, released),
  ]);
}

/** Writes each reported unit's report from its build, and removes any other unit's. */
export function updateApiReports(root: string): Problem[] {
  return units(root).flatMap((unit): Problem[] => {
    const dir = join(root, unit.dir, reportDir);
    const built = unit.reported ? declarations(root, unit) : new Map<string, string>();
    if (unit.reported && built.size === 0) {
      return [{ unit: unit.name, reason: "unbuilt" }];
    }
    rmSync(dir, { recursive: true, force: true });
    for (const [path, content] of built) {
      mkdirSync(dirname(join(dir, path)), { recursive: true });
      writeFileSync(join(dir, path), content);
    }
    return [];
  });
}
