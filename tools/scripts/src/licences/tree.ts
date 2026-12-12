import { mkdirSync, readFileSync, readdirSync, realpathSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

/** The project files the collector reads and writes, so a test can hand it a project in memory. */
export type Tree = {
  /** The text of the file at `path`, or `null` when there is none. */
  read: (path: string) => string | null;
  /** The names of the files directly in `dir`, none when it does not exist. */
  files: (dir: string) => string[];
  /** `dir` with its links resolved, or `null` when it does not exist. */
  realpath: (dir: string) => string | null;
  write: (path: string, text: string) => void;
};

export const DISK: Tree = {
  read: (path) => {
    try {
      return readFileSync(path, "utf8");
    } catch {
      return null;
    }
  },
  files: (dir) => {
    try {
      return readdirSync(dir, { withFileTypes: true })
        .filter((entry) => entry.isFile())
        .map((entry) => entry.name);
    } catch {
      return [];
    }
  },
  realpath: (dir) => {
    try {
      return realpathSync(dir);
    } catch {
      return null;
    }
  },
  write: (path, text) => {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, text);
  },
};

/** The text of the file at `path`, or an error that names it. */
export function readRequired(tree: Tree, path: string): string {
  const text = tree.read(path);
  if (text === null) {
    throw new Error(`${path} is missing`);
  }
  return text;
}
