import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

/** The name the template holds wherever a Package's own name goes. */
const placeholder = "package-name";

const template = "templates/package";

/** The template's group and Primitive, which go into the catalogue rather than into the copy. */
const templatePrimitives = "primitives.json";

const catalogueFile = ".ai/primitives.json";

/** The directory name of a Package, and the part of `@byarcadia-app/<name>` after the scope. */
const packageName = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;

type Entries = { groups: { id: string }[]; primitives: object[] };

type Catalogue = Entries & { version: number };

function isObject(value: unknown): value is object {
  return typeof value === "object" && value !== null;
}

function isGroup(value: unknown): value is Entries["groups"][number] {
  return isObject(value) && "id" in value && typeof value.id === "string";
}

function isEntries(value: unknown): value is Entries {
  return (
    isObject(value) &&
    "groups" in value &&
    Array.isArray(value.groups) &&
    value.groups.every(isGroup) &&
    "primitives" in value &&
    Array.isArray(value.primitives) &&
    value.primitives.every(isObject)
  );
}

function isCatalogue(value: unknown): value is Catalogue {
  return isEntries(value) && "version" in value && typeof value.version === "number";
}

function readEntries(root: string, file: string, name: string): Entries {
  const parsed: unknown = JSON.parse(
    readFileSync(join(root, file), "utf8").replaceAll(placeholder, name),
  );
  if (!isEntries(parsed)) {
    throw new Error(`${file} holds no groups of string ids, or no primitives array of objects`);
  }
  return parsed;
}

function readCatalogue(root: string): Catalogue {
  const parsed: unknown = JSON.parse(readFileSync(join(root, catalogueFile), "utf8"));
  if (!isCatalogue(parsed)) {
    throw new Error(
      `${catalogueFile} holds no version, no groups of string ids, or no primitives array of objects`,
    );
  }
  return parsed;
}

function lines(entries: object[]): string {
  return entries.map((entry) => JSON.stringify(entry)).join(",\n");
}

/** One entry to a line, which the formatter lays out as it lays out every other entry. */
function serialize({ version, groups, primitives }: Catalogue): string {
  return `{"version":${version},"groups":[\n${lines(groups)}\n],"primitives":[\n${lines(primitives)}\n]}\n`;
}

/**
 * Copies the template into `packages/<name>`, with `name` in place of the placeholder, and adds the
 * template's group and Primitive to the catalogue. Returns the paths it wrote, for the formatter.
 */
export function newPackage(root: string, name: string): string[] {
  if (!packageName.test(name)) {
    throw new Error(
      `${JSON.stringify(name)} is no Package name: lowercase words of letters and digits, joined by single hyphens, the first opening with a letter`,
    );
  }
  const target = join("packages", name);
  for (const unit of [target, join("tools", name)]) {
    if (existsSync(join(root, unit))) {
      throw new Error(`@byarcadia-app/${name} is taken: ${unit} exists`);
    }
  }
  const catalogue = readCatalogue(root);
  if (catalogue.groups.some((group) => group.id === name)) {
    throw new Error(`@byarcadia-app/${name} is taken: ${catalogueFile} has a group "${name}"`);
  }
  const added = readEntries(root, join(template, templatePrimitives), name);
  const files = readdirSync(join(root, template), { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name).slice(join(root, template).length + 1))
    .filter((file) => file !== templatePrimitives);
  for (const file of files) {
    const content = readFileSync(join(root, template, file), "utf8");
    mkdirSync(dirname(join(root, target, file)), { recursive: true });
    writeFileSync(join(root, target, file), content.replaceAll(placeholder, name));
  }
  writeFileSync(
    join(root, catalogueFile),
    serialize({
      version: catalogue.version,
      groups: [...catalogue.groups, ...added.groups],
      primitives: [...catalogue.primitives, ...added.primitives],
    }),
  );
  return [target, catalogueFile];
}
