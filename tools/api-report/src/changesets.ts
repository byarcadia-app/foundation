import { join } from "node:path";

import { filesIn } from "./files.ts";
import { filesAt } from "./git.ts";

const changesetDir = ".changeset";

/** A frontmatter line: a unit's name, quoted or bare, and its bump. */
const releaseLine = /^\s*(?:"([^"]+)"|'([^']+)'|([^\s"':]+))\s*:\s*(major|minor|patch|none)\s*$/;

function isChangeset(path: string): boolean {
  return path.endsWith(".md") && path !== "README.md" && !path.includes("/");
}

/** A changeset's frontmatter lines and the text after them. */
function splitChangeset(path: string, content: string): { lines: string[]; body: string } {
  const match = /^---\n((?:.*\n)*?)---(?:\n|$)/.exec(content.replaceAll("\r\n", "\n"));
  if (match?.[1] === undefined) {
    throw new Error(`${changesetDir}/${path} has no frontmatter`);
  }
  return {
    lines: match[1]
      .split("\n")
      .filter((line) => line.trim() !== "" && !line.trimStart().startsWith("#")),
    body: content.replaceAll("\r\n", "\n").slice(match[0].length),
  };
}

/** Each release a changeset names, as a unit and its bump. */
function releases(path: string, content: string): { name: string; bump: string }[] {
  return splitChangeset(path, content).lines.map((line) => {
    const [, double, single, bare, bump] = releaseLine.exec(line) ?? [];
    const name = double ?? single ?? bare;
    if (name === undefined || bump === undefined) {
      throw new Error(`${changesetDir}/${path}: cannot read "${line}" as a unit and its bump`);
    }
    return { name, bump };
  });
}

/** The units a changeset releases; a `none` bump writes no changelog entry, so it releases none. */
function releasedUnits(path: string, content: string): string[] {
  return releases(path, content)
    .filter(({ bump }) => bump !== "none")
    .map(({ name }) => name);
}

const breaking = "**Breaking:**";

/**
 * The changesets under `.changeset/` that are a `major` bump or mention **Breaking:** and do not
 * open with it, by path. A 0.x changelog files a breaking change under Minor Changes, so the
 * opening paragraph is what marks it.
 */
export function breakingNotFirst(root: string): string[] {
  return [...filesIn(join(root, changesetDir), isChangeset)]
    .filter(([path, content]) => {
      const body = splitChangeset(path, content).body.trimStart();
      const major = releases(path, content).some(({ bump }) => bump === "major");
      return (major || body.includes(breaking)) && !body.startsWith(breaking);
    })
    .map(([path]) => `${changesetDir}/${path}`);
}

/** The units released by a changeset added or edited since commit `base`. */
export function unitsReleasedSince(root: string, base: string): Set<string> {
  const atBase = filesAt({ root, base }, changesetDir, isChangeset);
  const now = filesIn(join(root, changesetDir), isChangeset);
  return new Set(
    [...now]
      .filter(([path, content]) => atBase.get(path) !== content)
      .flatMap(([path, content]) => releasedUnits(path, content)),
  );
}
