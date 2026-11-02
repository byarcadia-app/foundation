import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

export type Problem = {
  /** The decision record, from the repository's root. */
  file: string;
  /** The bullet's first line, from 1. */
  line: number;
  /** The Package the bullet opens with; none for a shared bullet. */
  subject: string | undefined;
  /** The other Packages that open one of its sentences. */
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

/** Each spelling of a Package in `packages/`, its directory's name and its published one, to the first. */
function packageNames(root: string): Map<string, string> {
  const parent = join(root, "packages");
  if (!existsSync(parent)) {
    return new Map();
  }
  return new Map(
    readdirSync(parent, { withFileTypes: true })
      .filter(
        (entry) => entry.isDirectory() && existsSync(join(parent, entry.name, "package.json")),
      )
      .flatMap(({ name }): [string, string][] => {
        const manifest = join(parent, name, "package.json");
        const parsed: unknown = JSON.parse(readFileSync(manifest, "utf8"));
        return hasName(parsed)
          ? [
              [name, name],
              [parsed.name, name],
            ]
          : [[name, name]];
      }),
  );
}

type Bullet = {
  /** From 1. */
  line: number;
  text: string;
};

const BULLET = /^\s*[-*+]\s+(.*)$/;
const INDENTED = /^\s+\S/;

/** The bullets under the `## Consequences` heading; an indented line goes on in the bullet above it. */
function consequences(markdown: string): Bullet[] {
  const bullets: Bullet[] = [];
  let isInSection = false;
  let current: Bullet | undefined;
  for (const [index, text] of markdown.split("\n").entries()) {
    const bullet = BULLET.exec(text);
    if (text.startsWith("## ")) {
      isInSection = text.slice(3).trim() === "Consequences";
      current = undefined;
    } else if (isInSection && bullet) {
      current = { line: index + 1, text: bullet[1] ?? "" };
      bullets.push(current);
    } else if (current && INDENTED.test(text)) {
      current.text += ` ${text.trim()}`;
    } else if (text.trim() !== "") {
      current = undefined;
    }
  }
  return bullets;
}

const OPENING_CODE = /^`([^`]+)`/;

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

function judge(file: string, { line, text }: Bullet, packages: Map<string, string>): Problem[] {
  const [subject, ...rest] = sentences(text).map((sentence) => {
    const code = OPENING_CODE.exec(sentence)?.[1];
    return code === undefined ? undefined : packages.get(code);
  });
  const others = new Set(
    rest.filter((opener): opener is string => opener !== undefined && opener !== subject),
  );
  return others.size > 0 ? [{ file, line, subject, others: [...others] }] : [];
}

/** Every Consequences bullet of a decision record that names more than one Package as its subject. */
export function checkAdrConsequences(root: string): Problem[] {
  const packages = packageNames(root);
  return records(root).flatMap((file) =>
    consequences(readFileSync(join(root, file), "utf8")).flatMap((bullet) =>
      judge(file, bullet, packages),
    ),
  );
}
