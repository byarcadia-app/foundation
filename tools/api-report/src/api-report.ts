import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { isDeepStrictEqual } from "node:util";

import { unitsReleasedSince } from "#src/changesets.ts";
import { filesIn, sameFiles } from "#src/files.ts";
import { filesAt } from "#src/git.ts";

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

type Manifest = Peers & {
  name: string;
  private?: boolean;
  scripts?: { build?: string };
};

type Unit = {
  name: string;
  /** Not private, so a changeset releases it to npm. */
  public: boolean;
  /** Public, with a build that emits declarations: only such a unit keeps a report. */
  reported: boolean;
  dir: string;
  peers: Peers;
};

function isScripts(value: unknown): value is Manifest["scripts"] {
  return (
    typeof value === "object" &&
    value !== null &&
    (!("build" in value) || typeof value.build === "string")
  );
}

function isManifest(value: unknown): value is Manifest {
  return (
    typeof value === "object" &&
    value !== null &&
    "name" in value &&
    typeof value.name === "string" &&
    (!("private" in value) || typeof value.private === "boolean") &&
    (!("scripts" in value) || isScripts(value.scripts))
  );
}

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
  const manifest: unknown = JSON.parse(content);
  if (!isManifest(manifest)) {
    throw new Error(`${path} has no name, or a \`private\` or \`scripts\` of the wrong type`);
  }
  return manifest;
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
function manifestAt(root: string, base: string, unit: Unit): Manifest | undefined {
  const path = "package.json";
  const content = filesAt(root, base, unit.dir, (file) => file === path).get(path);
  return content === undefined ? undefined : parseManifest(`${base}:${unit.dir}/${path}`, content);
}

/** Whether the unit kept a report at commit `base` by its manifest, so it predates the reports. */
function wasReportedAt(root: string, base: string, unit: Unit): boolean {
  const manifest = manifestAt(root, base, unit);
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
function reportProblems(root: string, base: string, unit: Unit, released: Set<string>): Problem[] {
  const committed = filesIn(join(root, unit.dir, reportDir), isDeclaration);
  if (!unit.reported) {
    return committed.size > 0 ? [{ unit: unit.name, reason: "stray" }] : [];
  }
  const built = declarations(root, unit);
  if (built.size === 0) {
    return [{ unit: unit.name, reason: "unbuilt" }];
  }
  const atBase = filesAt(root, base, join(unit.dir, reportDir), isDeclaration);
  const problems: Problem[] = [];
  if (!sameFiles(built, committed)) {
    problems.push({ unit: unit.name, reason: "stale" });
  }
  const changed =
    atBase.size > 0 ? !sameFiles(apiOf(built), apiOf(atBase)) : !wasReportedAt(root, base, unit);
  if (changed && !released.has(unit.name)) {
    problems.push({ unit: unit.name, reason: "no-changeset" });
  }
  return problems;
}

/** A public unit whose peers differ from its manifest at `base` needs a changeset since then. */
function peerProblems(root: string, base: string, unit: Unit, released: Set<string>): Problem[] {
  if (!unit.public) {
    return [];
  }
  const moved = !isDeepStrictEqual(unit.peers, peers(manifestAt(root, base, unit)));
  return moved && !released.has(unit.name)
    ? [{ unit: unit.name, reason: "peers-no-changeset" }]
    : [];
}

export function checkApiReports(root: string, base: string): Problem[] {
  const released = unitsReleasedSince(root, base);
  return units(root).flatMap((unit) => [
    ...reportProblems(root, base, unit, released),
    ...peerProblems(root, base, unit, released),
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
