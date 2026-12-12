import { afterEach, beforeEach, describe, expect, test, vi } from "vite-plus/test";

import {
  MIT,
  ROOT,
  STANDARD_TEXTS,
  project,
  type FixturePackage,
  type Manifest,
} from "#test/project.ts";

import { Acknowledgements, shippedIn } from "./collect.ts";
import {
  DEFAULT_FILE,
  licences,
  parseLicences,
  type Environment,
  type LicencesOptions,
} from "./command.ts";

const FILE = `${ROOT}/${DEFAULT_FILE}`;
const PROJECT = `${ROOT}/assets/acknowledgements/project.json`;
const WRITE: LicencesOptions = {
  check: false,
  file: DEFAULT_FILE,
  standard: "assets/acknowledgements/standard",
};
const CHECK: LicencesOptions = { ...WRITE, check: true };

const PACKAGES: FixturePackage[] = [
  {
    dir: "node_modules/app",
    manifest: {
      name: "app",
      version: "1.0.0",
      license: "MIT",
      dependencies: { helper: "1", sibling: "1", tooling: "1" },
    },
    licence: MIT("2024 Ada Lovelace"),
  },
  // Two packages without a licence file share one standard text, because they share an author.
  {
    dir: "node_modules/helper",
    manifest: { name: "helper", version: "1.0.0", license: "ISC", author: "Bea <bea@example.com>" },
  },
  {
    dir: "node_modules/sibling",
    manifest: { name: "sibling", version: "2.1.0", license: "ISC", author: { name: "Bea" } },
  },
  // A build tool the production dependencies also install, which the bundle never reaches.
  {
    dir: "node_modules/tooling",
    manifest: { name: "tooling", version: "1.0.0", license: "MIT" },
    licence: MIT("Tooling Authors"),
  },
  // Native code the JS bundle never imports.
  {
    dir: "node_modules/native-font",
    manifest: { name: "native-font", version: "3.0.0", license: "MIT" },
    licence: MIT("Font Authors"),
  },
];

const ROOT_MANIFEST: Manifest = { dependencies: { app: "1.0.0", "native-font": "3.0.0" } };

const SOURCES = [
  "/node_modules/app/build/index.js",
  `${ROOT}/node_modules/helper/index.js`,
  `${ROOT}/node_modules/sibling/index.js`,
  "/src/app/index.tsx",
];

type Setup = Environment & { tree: ReturnType<typeof project> };

function environment(
  tree = project(ROOT_MANIFEST, PACKAGES, STANDARD_TEXTS),
  native = ["native-font@3.0.0"],
): Setup {
  return {
    tree,
    shipping: { sources: () => SOURCES, native: () => new Set(native) },
  };
}

function writtenList(tree: { written: Map<string, string> }): Acknowledgements {
  return Acknowledgements.parse(JSON.parse(tree.written.get(FILE) ?? "null"));
}

let errors: string[];

beforeEach(() => {
  errors = [];
  vi.spyOn(console, "log").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation((line: string) => {
    errors.push(line);
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("licences", () => {
  test("lists a package the bundle holds, with the text it ships and its holder", () => {
    const env = environment();
    expect(licences(ROOT, WRITE, env)).toBe(0);
    const list = writtenList(env.tree);
    const app = list.works.find((entry) => entry.name === "app");
    expect(app).toMatchObject({ versions: ["1.0.0"], licence: "MIT", holder: "2024 Ada Lovelace" });
    expect(list.texts[app?.text ?? -1]).toBe(MIT("2024 Ada Lovelace"));
  });

  test("lists an autolinked native module the bundle never imports", () => {
    const env = environment();
    licences(ROOT, WRITE, env);
    const names = writtenList(env.tree).works.map((entry) => entry.name);
    expect(names).toContain("native-font");
  });

  test("leaves out a build tool a production dependency installs", () => {
    const env = environment();
    licences(ROOT, WRITE, env);
    const names = writtenList(env.tree).works.map((entry) => entry.name);
    expect(names).toEqual(["app", "helper", "native-font", "sibling"]);
  });

  test("stores a standard licence text once for the packages that share it", () => {
    const env = environment();
    licences(ROOT, WRITE, env);
    const list = writtenList(env.tree);
    const isc = list.works.filter((entry) => entry.licence === "ISC");
    expect(isc.map((entry) => entry.name)).toEqual(["helper", "sibling"]);
    expect(isc.every((entry) => entry.standard)).toBe(true);
    expect(isc[0]?.text).toBe(isc[1]?.text);
    expect(list.texts[isc[0]?.text ?? -1]).toBe(
      "ISC License\n\nCopyright (c) Bea\n\nPermission to use, copy, modify.",
    );
    expect(new Set(list.texts).size).toBe(list.texts.length);
  });

  test("lists the works outside node_modules with the holder of their text", () => {
    const tree = project(ROOT_MANIFEST, PACKAGES, {
      ...STANDARD_TEXTS,
      "assets/fonts/OFL.txt": "Copyright 2020 The Font Authors\r\n\r\nSIL Open Font License",
    });
    const env = environment(tree);
    tree.write(
      PROJECT,
      JSON.stringify({
        works: [{ name: "Sans Font", licence: "OFL-1.1", files: ["assets/fonts/OFL.txt"] }],
      }),
    );
    licences(ROOT, WRITE, env);
    const font = writtenList(tree).works.find((entry) => entry.name === "Sans Font");
    expect(font).toMatchObject({ versions: [], holder: "2020 The Font Authors" });
  });

  test("reads the licence of a package whose manifest names none from the app's own list", () => {
    const bare: FixturePackage = {
      dir: "node_modules/bare",
      manifest: { name: "bare", version: "1.0.0" },
    };
    const tree = project({ dependencies: { bare: "1" } }, [bare], {
      "assets/acknowledgements/standard/BSD-2-Clause.txt":
        "BSD 2-Clause License\n\nRedistribution.",
    });
    const env = environment(tree, []);
    env.shipping.sources = () => [`${ROOT}/node_modules/bare/index.js`];
    expect(() => licences(ROOT, WRITE, env)).toThrow("bare@1.0.0 names no licence");
    tree.write(PROJECT, JSON.stringify({ licenceOf: { bare: "BSD-2-Clause" } }));
    expect(licences(ROOT, WRITE, env)).toBe(0);
    expect(writtenList(tree).works[0]?.licence).toBe("BSD-2-Clause");
  });

  test("fails on a direct dependency that neither ships nor is named unshipped", () => {
    const tree = project(ROOT_MANIFEST, PACKAGES, STANDARD_TEXTS);
    const env = environment(tree, []);
    env.shipping.sources = () => ["/node_modules/helper/index.js"];
    expect(() => licences(ROOT, WRITE, env)).toThrow("app, native-font neither ship nor stand");
    tree.write(
      PROJECT,
      JSON.stringify({ unshipped: { app: "the web renderer", "native-font": "dev only" } }),
    );
    expect(licences(ROOT, WRITE, env)).toBe(0);
  });

  test("fails when a package has no text of its own and no standard one", () => {
    const tree = project(ROOT_MANIFEST, PACKAGES, {});
    expect(() => licences(ROOT, WRITE, environment(tree))).toThrow(
      "helper@1.0.0 ships no licence text",
    );
  });

  test("writes the file, and reads the standard texts, at the paths the options name", () => {
    const tree = project(ROOT_MANIFEST, PACKAGES, {
      "legal/standard/ISC.txt": "ISC License\n\nPermission to use.",
    });
    const env = environment(tree);
    const options = parseLicences(["--file", "legal/list.json", "--standard", "legal/standard"]);
    expect(options).toBeDefined();
    expect(licences(ROOT, options ?? WRITE, env)).toBe(0);
    expect(tree.written.has(`${ROOT}/legal/list.json`)).toBe(true);
    expect(tree.written.has(FILE)).toBe(false);
  });
});

/** An app whose list is written, to check. */
function written(): Setup {
  const env = environment();
  licences(ROOT, WRITE, env);
  return env;
}

describe("licences --check", () => {
  test("passes on the file it wrote", () => {
    const env = written();
    expect(licences(ROOT, CHECK, env)).toBe(0);
    expect(errors).toEqual([]);
  });

  test("fails when the file is missing", () => {
    expect(licences(ROOT, CHECK, environment())).toBe(1);
    expect(errors).toEqual([`licences: ${DEFAULT_FILE} is missing: run \`bascripts licences\``]);
  });

  test("fails on a stale file and writes nothing", () => {
    const env = written();
    const before = env.tree.written.get(FILE);
    env.tree.write(`${ROOT}/node_modules/app/LICENSE`, MIT("2025 Someone Else"));
    expect(licences(ROOT, CHECK, env)).toBe(1);
    expect(errors).toEqual([
      `licences: ${DEFAULT_FILE} is stale: run \`bascripts licences\` and commit it`,
    ]);
    expect(env.tree.written.get(FILE)).toBe(before);
  });

  test("fails on a package a bump installed under a version the file lacks", () => {
    const env = written();
    env.tree.write(
      `${ROOT}/node_modules/helper/package.json`,
      JSON.stringify({ name: "helper", version: "1.1.0", license: "ISC", author: "Bea" }),
    );
    expect(() => licences(ROOT, CHECK, env)).toThrow(
      "helper@1.0.0 ships, but no production dependency installs it",
    );
  });

  test("fails when autolinking builds in a package the file lacks", () => {
    const env = written();
    env.tree.write(
      `${ROOT}/node_modules/native-camera/package.json`,
      JSON.stringify({ name: "native-camera", version: "1.0.0", license: "MIT" }),
    );
    env.tree.write(`${ROOT}/node_modules/native-camera/LICENSE`, MIT("Camera Authors"));
    env.tree.write(
      `${ROOT}/package.json`,
      JSON.stringify({ dependencies: { app: "1", "native-font": "3", "native-camera": "1" } }),
    );
    env.shipping.native = () => new Set(["native-font@3.0.0", "native-camera@1.0.0"]);
    expect(licences(ROOT, CHECK, env)).toBe(1);
  });

  test("holds the bundle to the packages the file lists, without exporting it again", () => {
    const env = written();
    env.shipping.sources = () => {
      throw new Error("the check exported the bundle");
    };
    expect(licences(ROOT, CHECK, env)).toBe(0);
    expect(shippedIn(writtenList(env.tree))).toContain("app@1.0.0");
  });

  test.each([['{"works":"none"}'], ["not json"]])("fails on a file that is no list: %s", (text) => {
    const env = written();
    env.tree.write(FILE, text);
    expect(licences(ROOT, CHECK, env)).toBe(1);
    expect(errors).toEqual([
      `licences: ${DEFAULT_FILE} is stale: run \`bascripts licences\` and commit it`,
    ]);
  });
});

describe("the project file", () => {
  const SHOWN = "assets/acknowledgements/project.json";

  test("reads works, licence overrides and unshipped dependencies from the file beside the list", () => {
    const tree = project(ROOT_MANIFEST, PACKAGES, {
      ...STANDARD_TEXTS,
      "assets/fonts/OFL.txt": "Copyright 2020 The Font Authors\n\nSIL Open Font License",
    });
    tree.write(
      PROJECT,
      JSON.stringify({
        works: [
          {
            name: "Sans Font",
            licence: "OFL-1.1",
            holder: "Font Foundry",
            files: ["assets/fonts/OFL.txt"],
          },
        ],
        unshipped: { "native-font": "dev only" },
      }),
    );
    expect(licences(ROOT, WRITE, environment(tree, []))).toBe(0);
    const list = writtenList(tree);
    expect(list.works.find((entry) => entry.name === "Sans Font")).toMatchObject({
      licence: "OFL-1.1",
      holder: "Font Foundry",
    });
  });

  test("reads the file beside the list a flag moves", () => {
    const tree = project(ROOT_MANIFEST, PACKAGES, {
      "legal/standard/ISC.txt": "ISC License\n\nPermission to use.",
    });
    tree.write(`${ROOT}/legal/project.json`, JSON.stringify({ unshipped: { "native-font": "x" } }));
    const options = parseLicences(["--file", "legal/list.json", "--standard", "legal/standard"]);
    expect(licences(ROOT, options ?? WRITE, environment(tree, []))).toBe(0);
  });

  test("reads each field as empty when the file is missing", () => {
    const env = environment();
    expect(licences(ROOT, WRITE, env)).toBe(0);
    expect(writtenList(env.tree).works.map((entry) => entry.name)).toEqual([
      "app",
      "helper",
      "native-font",
      "sibling",
    ]);
  });

  test("reads each field as empty when the file leaves it out", () => {
    const tree = project(ROOT_MANIFEST, PACKAGES, STANDARD_TEXTS);
    tree.write(PROJECT, "{}");
    expect(licences(ROOT, WRITE, environment(tree))).toBe(0);
  });

  test.each([
    ["not json", `${SHOWN} is not JSON`],
    ['{"works":"none"}', `${SHOWN}: works: `],
    ['{"works":[{"name":"A","licence":"MIT"}]}', `${SHOWN}: works.0.files: `],
    ['{"licenceOf":{"bare":1}}', `${SHOWN}: licenceOf.bare: `],
    ['{"unshipped":[]}', `${SHOWN}: unshipped: `],
    ['{"unshiped":{}}', `${SHOWN}: the file: `],
  ])("fails on a malformed file with its path and the field: %s", (text, message) => {
    const tree = project(ROOT_MANIFEST, PACKAGES, STANDARD_TEXTS);
    tree.write(PROJECT, text);
    expect(() => licences(ROOT, WRITE, environment(tree))).toThrow(message);
  });
});

describe("parseLicences", () => {
  test("defaults to the paths of the stack", () => {
    expect(parseLicences([])).toStrictEqual({
      check: false,
      file: "assets/acknowledgements/licences.json",
      standard: "assets/acknowledgements/standard",
    });
  });

  test("reads the check mode and both paths", () => {
    expect(parseLicences(["--check", "--file", "a.json", "--standard", "texts"])).toStrictEqual({
      check: true,
      file: "a.json",
      standard: "texts",
    });
  });

  test.each([[["--write"]], [["extra"]], [["--file"]], [["--check=yes"]]])("refuses %j", (args) => {
    expect(parseLicences(args)).toBeUndefined();
  });
});
