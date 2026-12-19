import { chmodSync, existsSync } from "node:fs";
import { join } from "node:path";

import { expect, test } from "vite-plus/test";

import { catalogue, read, repository, write } from "#test/fixture.ts";

import { newPackage } from "./new-package.ts";

test("copies the template into packages/<name>, with the name in place of the placeholder", () => {
  const root = repository();

  expect(newPackage(root, "widgets")).toEqual(["packages/widgets", ".ai/primitives.json"]);
  expect(read(root, "packages/widgets/package.json")).toBe(
    '{ "name": "@byarcadia-app/widgets" }\n',
  );
  expect(read(root, "packages/widgets/README.md")).toBe("# @byarcadia-app/widgets\n");
  expect(read(root, "packages/widgets/src/index.ts")).toBe('export const name = "widgets";\n');
});

test("puts the name in place of the placeholder in a path too, as a Package skill's folder needs", () => {
  const root = repository();
  const skill = "skills/byarcadia-app-package-name/SKILL.md";
  write(root, `templates/package/${skill}`, "name: byarcadia-app-package-name\n");

  newPackage(root, "widgets");

  expect(read(root, "packages/widgets/skills/byarcadia-app-widgets/SKILL.md")).toBe(
    "name: byarcadia-app-widgets\n",
  );
  expect(existsSync(join(root, "packages/widgets", skill))).toBe(false);
});

test("adds the template's group and Primitive to the catalogue, renamed, and leaves them out of the copy", () => {
  const root = repository();

  newPackage(root, "widgets");

  expect(existsSync(join(root, "packages/widgets/primitives.json"))).toBe(false);
  // One entry to a line: the formatter then lays each one out as the rest of the catalogue.
  expect(read(root, ".ai/primitives.json")).toBe(
    [
      '{"version":1,"groups":[',
      '{"id":"dates","name":"@byarcadia-app/dates"},',
      '{"id":"widgets","name":"@byarcadia-app/widgets"}',
      '],"primitives":[',
      '{"id":"dates-package","name":"dates Package","group":"dates","summary":"Calendar days","code":["packages/dates"],"docs":["packages/dates/README.md#setup"]},',
      '{"id":"widgets-package","name":"widgets Package","group":"widgets","summary":"The entry point","code":["packages/widgets"],"docs":["packages/widgets/README.md#setup"]}',
      "]}",
      "",
    ].join("\n"),
  );
});

test.each(["Widgets", "my_widgets", "-widgets", "widgets-", "2d-widgets", "widgets/ui", ""])(
  "refuses %j, which is no Package name, and writes nothing",
  (name) => {
    const root = repository();

    expect(() => {
      newPackage(root, name);
    }).toThrow(
      `${JSON.stringify(name)} is no Package name: lowercase words of letters and digits, joined by single hyphens, the first opening with a letter`,
    );
    expect(existsSync(join(root, "packages", name, "package.json"))).toBe(false);
    expect(read(root, ".ai/primitives.json")).toBe(catalogue);
  },
);

test("refuses the name of a Package, and leaves it as it is", () => {
  const root = repository();

  expect(() => {
    newPackage(root, "dates");
  }).toThrow("@byarcadia-app/dates is taken: packages/dates exists");
  expect(read(root, "packages/dates/package.json")).toBe('{ "name": "@byarcadia-app/dates" }\n');
  expect(read(root, ".ai/primitives.json")).toBe(catalogue);
});

test("refuses the name of a Tool, which shares the scope, and writes nothing", () => {
  const root = repository();
  write(root, "tools/widgets/package.json", '{ "name": "@byarcadia-app/widgets" }\n');

  expect(() => {
    newPackage(root, "widgets");
  }).toThrow("@byarcadia-app/widgets is taken: tools/widgets exists");
  expect(existsSync(join(root, "packages/widgets"))).toBe(false);
  expect(read(root, ".ai/primitives.json")).toBe(catalogue);
});

test("refuses a name the catalogue holds as a group, and writes nothing", () => {
  const root = repository();
  const withGroup = catalogue.replace(
    '"groups": [',
    '"groups": [{ "id": "widgets", "name": "@byarcadia-app/widgets" }, ',
  );
  write(root, ".ai/primitives.json", withGroup);

  expect(() => {
    newPackage(root, "widgets");
  }).toThrow('@byarcadia-app/widgets is taken: .ai/primitives.json has a group "widgets"');
  expect(existsSync(join(root, "packages/widgets"))).toBe(false);
  expect(read(root, ".ai/primitives.json")).toBe(withGroup);
});

test("refuses a name whose Primitive id the catalogue already holds, and writes nothing", () => {
  const root = repository();
  const withPrimitive = catalogue.replace('"id": "dates-package"', '"id": "widgets-package"');
  write(root, ".ai/primitives.json", withPrimitive);

  expect(() => {
    newPackage(root, "widgets");
  }).toThrow(
    '@byarcadia-app/widgets is taken: .ai/primitives.json has a Primitive "widgets-package"',
  );
  expect(existsSync(join(root, "packages/widgets"))).toBe(false);
  expect(read(root, ".ai/primitives.json")).toBe(withPrimitive);
});

test("a template file it cannot read writes nothing, so the name stays free", () => {
  const root = repository();
  chmodSync(join(root, "templates/package/src/index.ts"), 0o000);

  expect(() => {
    newPackage(root, "widgets");
  }).toThrow("EACCES");
  expect(existsSync(join(root, "packages/widgets"))).toBe(false);
  expect(read(root, ".ai/primitives.json")).toBe(catalogue);
});

/** The message `newPackage` fails with. */
function refusal(root: string): string {
  try {
    newPackage(root, "widgets");
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
  throw new Error("newPackage did not fail");
}

test.each([
  ["a catalogue with no version", '{ "groups": [], "primitives": [] }', "version"],
  [
    "a group without a string id",
    '{ "version": 1, "groups": [{ "id": 7 }], "primitives": [] }',
    "groups[0].id",
  ],
  [
    "primitives that are no array",
    '{ "version": 1, "groups": [], "primitives": {} }',
    "primitives",
  ],
])("refuses %s, names the file and the field, and writes nothing", (_case, malformed, field) => {
  const root = repository();
  write(root, ".ai/primitives.json", malformed);

  const message = refusal(root);

  expect(message).toContain(".ai/primitives.json is malformed:");
  expect(message).toContain(field);
  expect(existsSync(join(root, "packages/widgets"))).toBe(false);
  expect(read(root, ".ai/primitives.json")).toBe(malformed);
});

test("refuses a template whose Primitive has no string id, names the file and the field, and writes nothing", () => {
  const root = repository();
  write(
    root,
    "templates/package/primitives.json",
    '{ "groups": [], "primitives": [{ "name": "package-name Package" }] }',
  );

  const message = refusal(root);

  expect(message).toContain("templates/package/primitives.json is malformed:");
  expect(message).toContain("primitives[0].id");
  expect(existsSync(join(root, "packages/widgets"))).toBe(false);
  expect(read(root, ".ai/primitives.json")).toBe(catalogue);
});

test("writes back the fields of an entry it does not read", () => {
  const root = repository();
  write(
    root,
    ".ai/primitives.json",
    '{ "version": 1, "groups": [{ "id": "dates", "extra": [1, 2] }], "primitives": [] }',
  );

  newPackage(root, "widgets");

  expect(read(root, ".ai/primitives.json")).toContain('{"id":"dates","extra":[1,2]}');
});
