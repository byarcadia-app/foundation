import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

export type Problem = {
  /** The decision record, from the repository's root. */
  file: string;
  /** The bullet's first line, from 1. */
  line: number;
  /** The Package the bullet opens with; none for a shared bullet. */
  subject: string | undefined;
  /** The other Packages its sentences open with. */
  others: string[];
};

const RECORDS = "docs/adr";
const RECORD = /^\d+-.+\.md$/;

function records(root: string): string[] {
  const dir = join(root, RECORDS);
  if (!existsSync(dir)) {
    return [];
  }
  return readdirSync(dir)
    .filter((name) => RECORD.test(name))
    .toSorted()
    .map((name) => `${RECORDS}/${name}`);
}

function hasName(value: unknown): value is { name: string } {
  return (
    typeof value === "object" && value !== null && "name" in value && typeof value.name === "string"
  );
}

/** Maps each name a record may give a Package, its directory's and its published one, to the first. */
function packageSpellings(root: string): Map<string, string> {
  const parent = join(root, "packages");
  if (!existsSync(parent)) {
    return new Map();
  }
  return new Map(
    readdirSync(parent, { withFileTypes: true })
      .filter(
        (entry) => entry.isDirectory() && existsSync(join(parent, entry.name, "package.json")),
      )
      .flatMap(({ name: directory }): [string, string][] => {
        const path = `packages/${directory}/package.json`;
        const manifest: unknown = JSON.parse(readFileSync(join(root, path), "utf8"));
        if (!hasName(manifest)) {
          throw new Error(`${path} has no name`);
        }
        return [
          [directory, directory],
          [manifest.name, directory],
        ];
      }),
  );
}

type Bullet = {
  /** From 1. */
  line: number;
  text: string;
};

const FENCE = /^\s*(?:```|~~~)/;
const BULLET = /^\s*[-*+]\s+(.*)$/;
const INDENTED = /^\s+\S/;

/**
 * The bullets under the `## Consequences` heading, fenced blocks left out. A bullet goes on in an
 * indented line, and in an unindented one right below its text.
 */
function consequences(markdown: string): Bullet[] {
  const bullets: Bullet[] = [];
  let isInSection = false;
  let isInFence = false;
  let current: Bullet | undefined;
  let isBelowBulletText = false;
  for (const [index, text] of markdown.split("\n").entries()) {
    if (FENCE.test(text)) {
      isInFence = !isInFence;
      isBelowBulletText = false;
      continue;
    }
    if (isInFence) {
      continue;
    }
    const bullet = BULLET.exec(text);
    const isBlank = text.trim() === "";
    if (text.startsWith("## ")) {
      isInSection = text.slice(3).trim() === "Consequences";
      current = undefined;
    } else if (isInSection && bullet) {
      current = { line: index + 1, text: bullet[1] ?? "" };
      bullets.push(current);
    } else if (current && !isBlank && (isBelowBulletText || INDENTED.test(text))) {
      current.text += ` ${text.trim()}`;
    } else if (!isBlank) {
      current = undefined;
    }
    isBelowBulletText = current !== undefined && !isBlank;
  }
  return bullets;
}

/** The code spans a sentence opens with, joined by commas, `and` or `or`: its subjects. */
const OPENING_CODE = /^`[^`]+`(?:(?:,|,?\s+and|,?\s+or)\s+`[^`]+`)*/;
const CODE = /`([^`]+)`/g;

const SENTENCE_END = new Set([".", "!", "?", ";"]);

/** The sentences of `text`, and the clauses a semicolon starts; a code span never ends one. */
function sentences(text: string): string[] {
  const found: string[] = [];
  let start = 0;
  let isInCode = false;
  for (let at = 0; at < text.length; at++) {
    const char = text[at] ?? "";
    if (char === "`") {
      isInCode = !isInCode;
    } else if (!isInCode && SENTENCE_END.has(char) && /\s/.test(text[at + 1] ?? "")) {
      found.push(text.slice(start, at + 1).trim());
      start = at + 1;
    }
  }
  return [...found, text.slice(start).trim()];
}

/** The Packages a sentence opens with, as their directory's names. */
function subjects(sentence: string, packages: Map<string, string>): string[] {
  const opening = OPENING_CODE.exec(sentence)?.[0] ?? "";
  return [...opening.matchAll(CODE)].flatMap(([, code = ""]) => {
    const name = packages.get(code);
    return name === undefined ? [] : [name];
  });
}

function judge(file: string, { line, text }: Bullet, packages: Map<string, string>): Problem[] {
  const [first = [], ...rest] = sentences(text).map((sentence) => subjects(sentence, packages));
  const [subject, ...joined] = first;
  const others = new Set([...joined, ...rest.flat()].filter((name) => name !== subject));
  return others.size > 0 ? [{ file, line, subject, others: [...others] }] : [];
}

/**
 * Every Consequences bullet of a decision record that names a Package other than its own as a
 * subject: a second one, or any one in a shared bullet.
 */
export function checkAdrConsequences(root: string): Problem[] {
  const packages = packageSpellings(root);
  return records(root).flatMap((file) =>
    consequences(readFileSync(join(root, file), "utf8")).flatMap((bullet) =>
      judge(file, bullet, packages),
    ),
  );
}
