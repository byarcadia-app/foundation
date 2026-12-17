// @vitest-environment node
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { expect, test } from "vite-plus/test";

const srcDir = fileURLToPath(new URL("../", import.meta.url));

/** Every non-test source file under `src`. */
function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      return sourceFiles(path);
    }
    return /\.tsx?$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name) ? [path] : [];
  });
}

/** The top-level text of the object literal that opens at `open`, with nested brackets blanked. */
function topLevel(source: string, open: number): string {
  let depth = 0;
  let out = "";
  for (let i = open; i < source.length; i++) {
    const char = source.charAt(i);
    if ("{([".includes(char)) {
      depth++;
    } else if ("})]".includes(char)) {
      depth--;
      if (depth === 0) {
        return out;
      }
    } else if (depth === 1) {
      out += char;
    }
  }
  return out;
}

// The Worklets Babel plugin workletizes the callbacks of a gesture hook's config object and throws
// on a SpreadElement in it, which fails Metro on the packed bundle but not the Node tests.
test("a gesture hook config object holds no spread", () => {
  const offenders: string[] = [];
  for (const file of sourceFiles(srcDir)) {
    const source = readFileSync(file, "utf8");
    for (const match of source.matchAll(/\buse[A-Za-z]*Gesture\(\s*\{/g)) {
      const open = match.index + match[0].length - 1;
      if (topLevel(source, open).includes("...")) {
        offenders.push(`${file.slice(srcDir.length)}: ${match[0].replace(/\s*\{$/, "")}`);
      }
    }
  }
  expect(offenders).toEqual([]);
});
