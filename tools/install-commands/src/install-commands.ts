import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

export type Problem = {
  /** The doc, from the repository's root. */
  file: string;
  /** From 1. */
  line: number;
  /** The Expo SDK modules the line installs with `pnpm add`. */
  modules: string[];
};

/** The directories whose subdirectories are the workspace's Packages and Tools. */
const unitRoots = ["packages", "tools"];

/** Each unit's README and the Markdown of the skills it ships, from the repository's root. */
function docs(root: string): string[] {
  return unitRoots.flatMap((unitRoot) => unitDocs(root, unitRoot));
}

function unitDocs(root: string, unitRoot: string): string[] {
  const parent = join(root, unitRoot);
  if (!existsSync(parent)) {
    return [];
  }
  return readdirSync(parent, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .flatMap((entry) => {
      const unit = join(unitRoot, entry.name);
      const readme = join(unit, "README.md");
      const skills = join(unit, "skills");
      return [
        ...(existsSync(join(root, readme)) ? [readme] : []),
        ...(existsSync(join(root, skills))
          ? readdirSync(join(root, skills), { recursive: true, encoding: "utf8" })
              .filter((path) => path.endsWith(".md"))
              .toSorted()
              .map((path) => join(skills, path))
          : []),
      ];
    });
}

type Code = {
  /** From 1. */
  line: number;
  code: string;
};

const FENCE = /^\s*(```|~~~)/;
const INLINE_CODE = /`([^`]+)`/g;

/**
 * The code on each line: the whole line inside a fenced block, its inline code outside one. A
 * fenced line that ends in `\` goes on in the next, and the joined command keeps its first line.
 */
function codeIn(markdown: string): Code[] {
  let isInFence = false;
  let continued: Code | undefined;
  return markdown.split("\n").flatMap((text, index): Code[] => {
    const line = index + 1;
    if (FENCE.test(text)) {
      isInFence = !isInFence;
      const unfinished = continued ? [continued] : [];
      continued = undefined;
      return unfinished;
    }
    if (isInFence) {
      const start = continued?.line ?? line;
      const code = continued ? `${continued.code} ${text}` : text;
      continued = code.trimEnd().endsWith("\\")
        ? { line: start, code: code.trimEnd().slice(0, -1) }
        : undefined;
      return continued ? [] : [{ line: start, code }];
    }
    return [...text.matchAll(INLINE_CODE)].map(([, code = ""]) => ({ line, code }));
  });
}

/** The subcommands pnpm runs as an add when they name a package. */
const ADD = new Set(["add", "i", "install"]);

/** pnpm's options before the subcommand that take the next word as their value. */
const OPTIONS_WITH_VALUE = new Set(["--filter", "-F", "--dir", "-C"]);

const unquote = (word: string): string => word.replace(/^["']|["']$/g, "");

/** An `expo-*` module is never scoped, so its first `@` starts the version. */
const withoutVersion = (module: string): string => {
  const [name = module] = module.split("@");
  return name;
};

/** The Expo SDK modules one shell command installs with pnpm's add. */
function addedExpoModules(command: string): string[] {
  const words = command.trim().split(/\s+/).map(unquote);
  if (words[0] !== "pnpm") {
    return [];
  }
  let at = 1;
  for (let option = words[at]; option?.startsWith("-"); option = words[at]) {
    at += OPTIONS_WITH_VALUE.has(option) ? 2 : 1;
  }
  if (!ADD.has(words[at] ?? "")) {
    return [];
  }
  return words
    .slice(at + 1)
    .filter((word) => word.startsWith("expo-"))
    .map(withoutVersion);
}

/** Every line of a unit's docs that installs an Expo SDK module with `pnpm add`. */
export function checkInstallCommands(root: string): Problem[] {
  return docs(root).flatMap((file) =>
    codeIn(readFileSync(join(root, file), "utf8")).flatMap(({ line, code }) => {
      const modules = code.split(/&&|\|\||[;|]/).flatMap(addedExpoModules);
      return modules.length > 0 ? [{ file, line, modules }] : [];
    }),
  );
}
