import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

import { onTestFinished } from "vite-plus/test";

export function write(root: string, path: string, content: string): void {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), content);
}

export function read(root: string, path: string): string {
  return readFileSync(join(root, path), "utf8");
}

/** The catalogue as the formatter leaves it, with one Package already in it. */
export const catalogue = `{
  "version": 1,
  "groups": [{ "id": "dates", "name": "@byarcadia-app/dates" }],
  "primitives": [
    {
      "id": "dates-package",
      "name": "dates Package",
      "group": "dates",
      "summary": "Calendar days",
      "code": ["packages/dates"],
      "docs": ["packages/dates/README.md#setup"]
    }
  ]
}
`;

/** The template's Primitive entry, with the placeholder name. */
export const templatePrimitives = `{
  "groups": [{ "id": "package-name", "name": "@byarcadia-app/package-name" }],
  "primitives": [
    {
      "id": "package-name-package",
      "name": "package-name Package",
      "group": "package-name",
      "summary": "The entry point",
      "code": ["packages/package-name"],
      "docs": ["packages/package-name/README.md#setup"]
    }
  ]
}
`;

/**
 * A repository in an empty directory, removed once the test finishes: a template of a manifest, a
 * README, a source file and its Primitive entry, and a catalogue that lists `dates`.
 */
export function repository(): string {
  const root = mkdtempSync(join(tmpdir(), "new-package-"));
  onTestFinished(() => {
    rmSync(root, { recursive: true, force: true });
  });
  write(root, "templates/package/package.json", '{ "name": "@byarcadia-app/package-name" }\n');
  write(root, "templates/package/README.md", "# @byarcadia-app/package-name\n");
  write(root, "templates/package/src/index.ts", 'export const name = "package-name";\n');
  write(root, "templates/package/primitives.json", templatePrimitives);
  write(root, ".ai/primitives.json", catalogue);
  write(root, "packages/dates/package.json", '{ "name": "@byarcadia-app/dates" }\n');
  return root;
}
