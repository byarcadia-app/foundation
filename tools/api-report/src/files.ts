import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

/** Each file under `dir` whose name `keep` accepts, by its path relative to `dir`. */
export function filesIn(dir: string, keep: (path: string) => boolean): Map<string, string> {
  if (!existsSync(dir)) {
    return new Map();
  }
  const paths = readdirSync(dir, { recursive: true, encoding: "utf8" }).filter(keep).toSorted();
  return new Map(paths.map((path) => [path, readFileSync(join(dir, path), "utf8")]));
}

export function sameFiles(left: Map<string, string>, right: Map<string, string>): boolean {
  return (
    left.size === right.size && [...left].every(([path, content]) => right.get(path) === content)
  );
}
