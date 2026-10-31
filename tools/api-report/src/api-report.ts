import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

import { unitsReleasedSince } from "#src/changesets.ts";
import { filesIn, sameFiles } from "#src/files.ts";
import { filesAt } from "#src/git.ts";

/** The directory beside a unit's `package.json` that holds its report. */
const reportDir = "api-report";

/** The directories whose subdirectories are the workspace's Packages and Tools. */
const unitRoots = ["packages", "tools"];

export type Problem = {
  unit: string;
  reason: "stale" | "stray" | "unbuilt" | "no-changeset";
};

type Unit = {
  name: string;
  /** Public, with a build that emits declarations: only such a unit keeps a report. */
  reported: boolean;
  dir: string;
};

type Manifest = {
  name: string;
  private?: boolean;
  scripts?: { build?: string };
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

/** Whether a unit's manifest makes it keep a report. */
function reported(path: string, content: string): boolean {
  const manifest = parseManifest(path, content);
  return manifest.private !== true && manifest.scripts?.build !== undefined;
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
        const content = readFileSync(path, "utf8");
        return { name: parseManifest(path, content).name, reported: reported(path, content), dir };
      });
  });
}

/** Whether the unit kept a report at commit `base` by its manifest, so it predates the reports. */
function wasReportedAt(root: string, base: string, unit: Unit): boolean {
  const path = "package.json";
  const content = filesAt(root, base, unit.dir, (file) => file === path).get(path);
  return content !== undefined && reported(`${base}:${unit.dir}/${path}`, content);
}

/** ESM only (ADR 0001), so the build emits `.d.ts` and nothing else. */
function isDeclaration(path: string): boolean {
  return path.endsWith(".d.ts");
}

function declarations(root: string, unit: Unit): Map<string, string> {
  return filesIn(join(root, unit.dir, "dist"), isDeclaration);
}

/**
 * Each reported unit's report must be what its build emits; one that differs from its report at
 * `base`, or is a new unit's first, needs a changeset since then. Any other unit keeps none.
 */
export function checkApiReports(root: string, base: string): Problem[] {
  const released = unitsReleasedSince(root, base);
  return units(root).flatMap((unit): Problem[] => {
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
    const changed = atBase.size > 0 ? !sameFiles(built, atBase) : !wasReportedAt(root, base, unit);
    if (changed && !released.has(unit.name)) {
      problems.push({ unit: unit.name, reason: "no-changeset" });
    }
    return problems;
  });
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
