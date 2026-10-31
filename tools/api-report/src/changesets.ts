import { join } from "node:path";

import { filesIn } from "#src/files.ts";
import { filesAt } from "#src/git.ts";

const changesetDir = ".changeset";

/** A frontmatter line: a unit's name, quoted or bare, and its bump. */
const releaseLine = /^\s*(?:"([^"]+)"|'([^']+)'|([^\s"':]+))\s*:\s*(major|minor|patch|none)\s*$/;

function isChangeset(path: string): boolean {
  return path.endsWith(".md") && path !== "README.md" && !path.includes("/");
}

/** The units a changeset releases; a `none` bump writes no changelog entry, so it releases none. */
function releasedUnits(path: string, content: string): string[] {
  const frontmatter = /^---\n((?:.*\n)*?)---(?:\n|$)/.exec(content.replaceAll("\r\n", "\n"))?.[1];
  if (frontmatter === undefined) {
    throw new Error(`${changesetDir}/${path} has no frontmatter`);
  }
  return frontmatter
    .split("\n")
    .filter((line) => line.trim() !== "" && !line.trimStart().startsWith("#"))
    .flatMap((line) => {
      const [, double, single, bare, bump] = releaseLine.exec(line) ?? [];
      const name = double ?? single ?? bare;
      if (name === undefined) {
        throw new Error(`${changesetDir}/${path}: cannot read "${line}" as a unit and its bump`);
      }
      return bump === "none" ? [] : [name];
    });
}

/** The units released by a changeset added or edited since commit `base`. */
export function unitsReleasedSince(root: string, base: string): Set<string> {
  const atBase = filesAt(root, base, changesetDir, isChangeset);
  const now = filesIn(join(root, changesetDir), isChangeset);
  return new Set(
    [...now]
      .filter(([path, content]) => atBase.get(path) !== content)
      .flatMap(([path, content]) => releasedUnits(path, content)),
  );
}
