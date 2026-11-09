import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";

/** The name the template holds wherever a Package's own name goes. */
const placeholder = "package-name";

const template = "templates/package";

/** The template's group and Primitive, which go into the catalogue rather than into the copy. */
const templatePrimitives = "primitives.json";

const catalogueFile = ".ai/primitives.json";

/** The directory name of a Package, and the part of `@byarcadia-app/<name>` after the scope. */
const packageName = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;

/** A group or a Primitive: only its id is read, and every other field is written back as it is. */
type Entry = { id: string };

/** The groups and Primitives of the catalogue, or the ones the template adds to it. */
type Entries = { groups: Entry[]; primitives: Entry[] };

type Catalogue = Entries & { version: number };

function isEntry(value: unknown): value is Entry {
  return (
    typeof value === "object" && value !== null && "id" in value && typeof value.id === "string"
  );
}

function isEntries(value: unknown): value is Entries {
  return (
    typeof value === "object" &&
    value !== null &&
    "groups" in value &&
    Array.isArray(value.groups) &&
    value.groups.every(isEntry) &&
    "primitives" in value &&
    Array.isArray(value.primitives) &&
    value.primitives.every(isEntry)
  );
}

function isCatalogue(value: unknown): value is Catalogue {
  return isEntries(value) && "version" in value && typeof value.version === "number";
}

function readTemplateEntries(root: string, name: string): Entries {
  const file = join(template, templatePrimitives);
  const parsed: unknown = JSON.parse(
    readFileSync(join(root, file), "utf8").replaceAll(placeholder, name),
  );
  if (!isEntries(parsed)) {
    throw new Error(`${file} holds no groups and primitives arrays of entries with a string id`);
  }
  return parsed;
}

function readCatalogue(root: string): Catalogue {
  const parsed: unknown = JSON.parse(readFileSync(join(root, catalogueFile), "utf8"));
  if (!isCatalogue(parsed)) {
    throw new Error(
      `${catalogueFile} holds no version, or no groups and primitives arrays of entries with a string id`,
    );
  }
  return parsed;
}

/** Why a Package or a Tool already holds `name`, or `undefined` while none does. */
function unitTakenBy(root: string, name: string): string | undefined {
  const unit = [join("packages", name), join("tools", name)].find((path) =>
    existsSync(join(root, path)),
  );
  return unit === undefined ? undefined : `${unit} exists`;
}

/** Why the catalogue already holds `name` or an entry of the template, or `undefined`. */
function catalogueTakenBy(name: string, catalogue: Catalogue, added: Entries): string | undefined {
  if (catalogue.groups.some((group) => group.id === name)) {
    return `${catalogueFile} has a group "${name}"`;
  }
  const clash = added.primitives.find(({ id }) =>
    catalogue.primitives.some((primitive) => primitive.id === id),
  );
  return clash === undefined ? undefined : `${catalogueFile} has a Primitive "${clash.id}"`;
}

function lines(entries: Entry[]): string {
  return entries.map((entry) => JSON.stringify(entry)).join(",\n");
}

/** One entry to a line, which the formatter lays out as it lays out every other entry. */
function serialize({ version, groups, primitives }: Catalogue): string {
  return `{"version":${version},"groups":[\n${lines(groups)}\n],"primitives":[\n${lines(primitives)}\n]}\n`;
}

/**
 * Copies the template into `packages/<name>`, with `name` in place of the placeholder, and adds the
 * template's group and Primitive to the catalogue. Reads everything before it writes, so a refusal
 * or a failed read writes nothing. Returns the paths it wrote, for the formatter.
 */
export function newPackage(root: string, name: string): string[] {
  if (!packageName.test(name)) {
    throw new Error(
      `${JSON.stringify(name)} is no Package name: lowercase words of letters and digits, joined by single hyphens, the first opening with a letter`,
    );
  }
  const catalogue = readCatalogue(root);
  const added = readTemplateEntries(root, name);
  const taken = unitTakenBy(root, name) ?? catalogueTakenBy(name, catalogue, added);
  if (taken !== undefined) {
    throw new Error(`@byarcadia-app/${name} is taken: ${taken}`);
  }
  const target = join("packages", name);
  const copies = readdirSync(join(root, template), { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => relative(join(root, template), join(entry.parentPath, entry.name)))
    .filter((file) => file !== templatePrimitives)
    .map((file) => ({
      path: join(root, target, file),
      content: readFileSync(join(root, template, file), "utf8").replaceAll(placeholder, name),
    }));
  for (const { path, content } of copies) {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, content);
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
