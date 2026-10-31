import { readFileSync } from "node:fs";
import { join } from "node:path";

/** The catalogue of Primitives, which names the docs each one is explained by. */
const catalogue = ".ai/primitives.json";

type Catalogue = { primitives: { docs?: string[] }[] };

function isString(value: unknown): value is string {
  return typeof value === "string";
}

function isStrings(value: unknown): value is string[] {
  return Array.isArray(value) && value.every(isString);
}

function isPrimitive(value: unknown): value is Catalogue["primitives"][number] {
  return (
    typeof value === "object" && value !== null && (!("docs" in value) || isStrings(value.docs))
  );
}

function isCatalogue(value: unknown): value is Catalogue {
  return (
    typeof value === "object" &&
    value !== null &&
    "primitives" in value &&
    Array.isArray(value.primitives) &&
    value.primitives.every(isPrimitive)
  );
}

/** Every doc a Primitive names, as `path` or `path#anchor` from the repository's root. */
export function listedDocs(root: string): Set<string> {
  const parsed: unknown = JSON.parse(readFileSync(join(root, catalogue), "utf8"));
  if (!isCatalogue(parsed)) {
    throw new Error(`${catalogue} has no primitives, or a primitive whose docs are not strings`);
  }
  return new Set(parsed.primitives.flatMap((primitive) => primitive.docs ?? []));
}
