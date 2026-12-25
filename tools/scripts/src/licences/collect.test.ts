import { describe, expect, test } from "vite-plus/test";

import { MIT, ROOT, STANDARD_TEXTS, project, type Manifest } from "#test/project.ts";

import { collectAcknowledgements, shippedIn, type Acknowledgements } from "./collect.ts";
import type { Project } from "./project.ts";

const tree = project(
  {
    dependencies: { app: "1.0.0", dual: "1.0.0", fonts: "1.0.0", header: "1.0.0", either: "1.0.0" },
    devDependencies: { lint: "1.0.0" },
  },
  [
    {
      dir: "node_modules/app",
      manifest: {
        name: "app",
        version: "1.0.0",
        license: "MIT",
        dependencies: { helper: "^2.0.0", shared: "1.0.0" },
        optionalDependencies: { "app-darwin-arm64": "1.0.0", "app-wasm": "1.0.0" },
      },
      licence: MIT("2024 Ada Lovelace"),
    },
    // `app` needs helper 2, nested under it; `shared` needs helper 1, hoisted to the top.
    {
      dir: "node_modules/app/node_modules/helper",
      manifest: {
        name: "helper",
        version: "2.0.0",
        license: "ISC",
        author: "Bea <bea@example.com>",
      },
    },
    {
      dir: "node_modules/helper",
      manifest: { name: "helper", version: "1.0.0", license: "ISC", author: { name: "Bea" } },
    },
    {
      dir: "node_modules/shared",
      manifest: { name: "shared", version: "1.0.0", license: "MIT", dependencies: { helper: "1" } },
      licence: MIT("Shared Authors"),
    },
    {
      dir: "node_modules/app-darwin-arm64",
      manifest: { name: "app-darwin-arm64", version: "1.0.0", license: "MIT", os: ["darwin"] },
    },
    {
      dir: "node_modules/lint",
      manifest: {
        name: "lint",
        version: "1.0.0",
        license: "MIT",
        dependencies: { "lint-core": "1" },
      },
      licence: MIT("Lint Authors"),
    },
    {
      dir: "node_modules/lint-core",
      manifest: { name: "lint-core", version: "1.0.0", license: "MIT" },
      licence: MIT("Lint Authors"),
    },
    {
      dir: "node_modules/fonts",
      manifest: { name: "fonts", version: "1.0.0", license: "MIT AND OFL-1.1" },
      licence: MIT("Font Authors"),
      extra: { LICENSE_FONT: "SIL Open Font License 1.1", "README.md": "Fonts" },
    },
    {
      dir: "node_modules/header",
      manifest: { name: "header", version: "1.0.0", license: "Apache-2.0" },
      licence: "Copyright 2013 Ada\n\nLicensed under the Apache License, Version 2.0.",
    },
    {
      dir: "node_modules/dual",
      manifest: { name: "dual", version: "1.0.0", license: "(MIT AND ISC)" },
      notice: "Dual\nCopyright 2025 Dual Authors",
    },
    {
      dir: "node_modules/either",
      manifest: { name: "either", version: "1.0.0", license: "(GPL-3.0 OR ISC)" },
    },
  ],
  STANDARD_TEXTS,
);

const base: Project = {
  root: ROOT,
  tree,
  standard: `${ROOT}/assets/acknowledgements/standard`,
  works: [],
  licenceOf: new Map(),
  unshipped: new Map(),
};

const list = collectAcknowledgements(base);
const names = list.works.map((entry) => entry.name);
const textOf = (name: string): string => {
  const entry = list.works.find((work) => work.name === name);
  return list.texts[entry?.text ?? -1] ?? "";
};

describe("collectAcknowledgements", () => {
  test("names each production dependency, direct and transitive", () => {
    expect(names).toEqual(["app", "dual", "either", "fonts", "header", "helper", "shared"]);
  });

  test("leaves out what only devDependencies reach", () => {
    expect(names).not.toContain("lint");
    expect(names).not.toContain("lint-core");
  });

  test("leaves out a platform binary and an optional dependency that is not installed", () => {
    expect(names).not.toContain("app-darwin-arm64");
    expect(names).not.toContain("app-wasm");
  });

  test("lists the versions of a package with one text in one entry, a nested copy included", () => {
    const helpers = list.works.filter((entry) => entry.name === "helper");
    expect(helpers.map((entry) => entry.versions)).toEqual([["1.0.0", "2.0.0"]]);
  });

  test("reads every licence file, LICENSE_FONT included, and no other file", () => {
    expect(textOf("fonts")).toBe(`${MIT("Font Authors")}\n\nSIL Open Font License 1.1`);
  });

  test("joins the standard text of every licence of an AND, then the NOTICE file", () => {
    const text = textOf("dual");
    expect(text.indexOf("MIT License")).toBe(0);
    expect(text.indexOf("ISC License")).toBeGreaterThan(0);
    expect(text.endsWith("Dual\nCopyright 2025 Dual Authors")).toBe(true);
  });

  test("takes the standard text of the first term of an OR that has one", () => {
    expect(textOf("either").startsWith("ISC License")).toBe(true);
  });

  test("adds the Apache-2.0 licence to a package that ships only its header", () => {
    const header = list.works.find((entry) => entry.name === "header");
    expect(header?.holder).toBe("2013 Ada");
    expect(textOf("header").startsWith("Copyright 2013 Ada")).toBe(true);
    expect(textOf("header")).toContain("TERMS AND CONDITIONS");
  });

  test("keeps each text once", () => {
    expect(new Set(list.texts).size).toBe(list.texts.length);
  });
});

describe("collectAcknowledgements with shipped", () => {
  test("keeps only the packages the bundle holds", () => {
    const kept = collectAcknowledgements(base, new Set(["app@1.0.0", "helper@2.0.0"]));
    expect(kept.works.map((entry) => [entry.name, entry.versions])).toEqual([
      ["app", ["1.0.0"]],
      ["helper", ["2.0.0"]],
    ]);
  });

  test("fails on a bundled package that no production dependency installs", () => {
    expect(() => collectAcknowledgements(base, new Set(["lint@1.0.0"]))).toThrow(
      "lint@1.0.0 ships, but no production dependency installs it: run `bascripts licences`",
    );
  });
});

/** An app that depends on `router`, which has the fields of `manifest`, and on what `root` adds. */
const router = (manifest: Manifest, root: Manifest = {}): Project => ({
  ...base,
  tree: project(
    { ...root, dependencies: { router: "1.0.0", ...root.dependencies } },
    [
      {
        dir: "node_modules/router",
        manifest: { name: "router", version: "1.0.0", license: "MIT", ...manifest },
        licence: MIT("Router Authors"),
      },
      {
        dir: "node_modules/masked",
        manifest: { name: "masked", version: "0.3.2", license: "MIT" },
        licence: MIT("Masked Authors"),
      },
      {
        dir: "node_modules/base",
        manifest: { name: "base", version: "1.0.0", license: "MIT" },
        licence: MIT("Base Authors"),
      },
    ],
    STANDARD_TEXTS,
  ),
});

describe("collectAcknowledgements with peer dependencies", () => {
  test("lists a shipped package that only an optional peer dependency installs", () => {
    const app = router({
      peerDependencies: { masked: "^0.3.2" },
      peerDependenciesMeta: { masked: { optional: true } },
    });
    const { works } = collectAcknowledgements(app, new Set(["router@1.0.0", "masked@0.3.2"]));
    expect(works.map((entry) => entry.name)).toEqual(["masked", "router"]);
  });

  test("lists what a package installed as a peer dependency depends on", () => {
    const app = router({ peerDependencies: { masked: "*" } });
    app.tree.write(
      `${ROOT}/node_modules/masked/package.json`,
      JSON.stringify({
        name: "masked",
        version: "0.3.2",
        license: "MIT",
        peerDependencies: { base: "1" },
      }),
    );
    const { works } = collectAcknowledgements(app);
    expect(works.map((entry) => entry.name)).toEqual(["base", "masked", "router"]);
  });

  test("keeps the list when a dependency of the app is a peer dependency too", () => {
    const root = { dependencies: { masked: "0.3.2", base: "1.0.0" } };
    const app = router({ peerDependencies: { base: "1" } }, root);
    expect(collectAcknowledgements(app)).toEqual(collectAcknowledgements(router({}, root)));
  });

  test("fails on a shipped peer dependency that the app installs as a devDependency", () => {
    const root = { devDependencies: { masked: "0.3.2" } };
    const app = router({ peerDependencies: { masked: "*" } }, root);
    expect(() => collectAcknowledgements(app, new Set(["masked@0.3.2"]))).toThrow(
      "masked@0.3.2 ships, but no production dependency installs it",
    );
  });

  test("leaves out a peer dependency that is not installed", () => {
    const { works } = collectAcknowledgements(router({ peerDependencies: { web: "*" } }));
    expect(works.map((entry) => entry.name)).toEqual(["router"]);
  });

  test("fails on a missing dependency that is a peer dependency too", () => {
    const app = router({ dependencies: { web: "*" }, peerDependencies: { web: "*" } });
    expect(() => collectAcknowledgements(app)).toThrow(
      "web, a dependency of router@1.0.0, is not installed: run `pnpm install`",
    );
  });
});

describe("shippedIn", () => {
  test("lists each version of each package and skips a work without one", () => {
    const withWork: Acknowledgements = {
      works: [
        ...list.works,
        {
          name: "Open Data",
          versions: [],
          licence: "CC-BY-4.0",
          holder: null,
          text: 0,
          standard: false,
        },
      ],
      texts: list.texts,
    };
    const keys = shippedIn(withWork);
    expect(keys.has("helper@1.0.0") && keys.has("helper@2.0.0")).toBe(true);
    expect([...keys].some((key) => key.startsWith("Open Data"))).toBe(false);
  });
});
