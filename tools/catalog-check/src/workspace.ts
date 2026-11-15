import { readFileSync } from "node:fs";
import { join } from "node:path";

/** A blank line or one that holds only a comment, in a YAML file. */
const blankOrComment = /^\s*(?:#.*)?$/;

/**
 * A run of entries in the default catalog, version by name, and the comment lines above it joined
 * by spaces.
 */
export type CatalogBlock = { comment: string; versions: Map<string, string> };

/** The blocks of the default catalog of `pnpm-workspace.yaml`, in order. */
export function catalogBlocks(root: string): CatalogBlock[] {
  const workspace = readFileSync(join(root, "pnpm-workspace.yaml"), "utf8");
  // Its indented lines, blank and comment lines among them, up to the next top-level line.
  const lines = /^catalog:\n((?:(?: .*)?\n)+)/m.exec(workspace)?.[1]?.split("\n") ?? [];
  const blocks: CatalogBlock[] = [];
  let current: CatalogBlock = { comment: "", versions: new Map() };
  for (const line of lines) {
    const comment = /^ *# ?(.*)$/.exec(line)?.[1];
    if (comment !== undefined) {
      if (current.versions.size > 0) {
        blocks.push(current);
        current = { comment: "", versions: new Map() };
      }
      current.comment = current.comment === "" ? comment : `${current.comment} ${comment}`;
    } else if (!blankOrComment.test(line)) {
      const entry = /^ +"?([^\s"#:]+)"?: (\S+)$/.exec(line);
      if (entry?.[1] === undefined || entry[2] === undefined) {
        throw new Error(`The catalog holds a line that is not \`name: version\`: ${line}`);
      }
      current.versions.set(entry[1], entry[2]);
    }
  }
  if (current.versions.size > 0) {
    blocks.push(current);
  }
  return blocks;
}

/** The version the default catalog of `pnpm-workspace.yaml` holds each name at. */
export function catalog(root: string): Map<string, string> {
  return new Map(catalogBlocks(root).flatMap(({ versions }) => [...versions]));
}

/**
 * The update types each `ignore` entry of `.github/dependabot.yml` names, by dependency; an empty
 * list ignores every update.
 */
export function dependabotIgnores(root: string): Map<string, string[]> {
  const config = readFileSync(join(root, ".github", "dependabot.yml"), "utf8");
  const ignores = new Map<string, string[]>();
  let current: string | undefined;
  for (const line of config.split("\n")) {
    const name = /^ +- dependency-name: "([^"]+)"$/.exec(line)?.[1];
    if (name !== undefined) {
      current = name;
      ignores.set(name, []);
    } else if (current !== undefined && /^ +update-types:/.test(line)) {
      const types = /^ +update-types: \[(.*)\]$/.exec(line)?.[1];
      if (types === undefined) {
        throw new Error(`Dependabot's \`update-types\` is not one \`[...]\` line: ${line}`);
      }
      ignores.set(
        current,
        [...types.matchAll(/"([^"]+)"/g)].flatMap((type) => type[1] ?? []),
      );
    } else if (!blankOrComment.test(line)) {
      current = undefined;
    }
  }
  return ignores;
}

/** The top-level keys of `pnpm-workspace.yaml` whose every entry needs the reason it exists. */
const reasonedKeys = ["minimumReleaseAgeExclude", "trustPolicyExclude", "overrides"];

function isComment(line: string | undefined): boolean {
  return /^\s*#/.test(line ?? "");
}

/**
 * The entries of `reasonedKeys` with no comment directly above: an entry has one when the line
 * before it is a comment, or when it is its key's first and the line before the key is one.
 */
export function uncommentedEntries(root: string): string[] {
  const lines = readFileSync(join(root, "pnpm-workspace.yaml"), "utf8").split("\n");
  const missing: string[] = [];
  let key: string | undefined;
  let keyLine = 0;
  lines.forEach((line, index) => {
    const top = /^([A-Za-z]\w*):/.exec(line)?.[1];
    if (top !== undefined) {
      key = top;
      keyLine = index;
      return;
    }
    const entry = /^ +(?:- )?"?([^\s"#:]+)"?(?::.*)?$/.exec(line)?.[1];
    if (
      key === undefined ||
      !reasonedKeys.includes(key) ||
      entry === undefined ||
      isComment(line)
    ) {
      return;
    }
    const firstOfKey = keyLine === index - 1;
    if (!isComment(lines[index - 1]) && !(firstOfKey && isComment(lines[keyLine - 1]))) {
      missing.push(`${key}: ${entry}`);
    }
  });
  return missing;
}
