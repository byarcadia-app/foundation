import { readFileSync, realpathSync } from "node:fs";
import { findPackageJSON } from "node:module";
import { pathToFileURL } from "node:url";

import { expect, test } from "vite-plus/test";

// One Vite+ bump moves seven pins (ADR 0005), anti-slop's three among them. Dependabot proposes
// `vite-plus`, `oxlint` and `@oxlint/plugins`, never the `vite` catalog alias, so a bump that
// splits them fails here.

type Installed = {
  name: string;
  version: string;
  url: URL;
};

function isManifest(value: unknown): value is Pick<Installed, "name" | "version"> {
  return (
    typeof value === "object" &&
    value !== null &&
    "name" in value &&
    typeof value.name === "string" &&
    "version" in value &&
    typeof value.version === "string"
  );
}

function installed(specifier: string, base: URL): Installed {
  const path = findPackageJSON(specifier, base);
  if (path === undefined) {
    throw new Error(`${specifier} is not installed where ${base.href} resolves it`);
  }

  const manifest: unknown = JSON.parse(readFileSync(path, "utf8"));
  if (!isManifest(manifest)) {
    throw new Error(`${path} has no name and version`);
  }

  // pnpm links each package from its store; its own dependencies resolve from the real path.
  return { name: manifest.name, version: manifest.version, url: pathToFileURL(realpathSync(path)) };
}

function nameAtVersion({ name, version }: Installed): string {
  return `${name}@${version}`;
}

const here = new URL(import.meta.url);

test("the `vite` catalog alias names the core that the `vite-plus` the catalog pins depends on", () => {
  const workspace = readFileSync(new URL("../../pnpm-workspace.yaml", here), "utf8");
  // The `catalog:` block: its indented `name: version` lines, up to the first blank line.
  const block = /^catalog:\n((?: +.*\n)+)/m.exec(workspace)?.[1] ?? "";
  const catalog = new Map(
    [...block.matchAll(/^ +([^\s:#]+): (\S+)$/gm)].map(([, name, version]) => [name, version]),
  );

  const vitePlus = installed("vite-plus", here);
  const manifest: unknown = JSON.parse(readFileSync(vitePlus.url, "utf8"));

  expect(vitePlus.version).toBe(catalog.get("vite-plus"));
  expect(manifest).toMatchObject({ dependencies: { vite: catalog.get("vite") } });
});

test.each(["oxlint", "@oxlint/plugins"])("anti-slop runs on the %s Vite+ ships", (name) => {
  const vitePlus = installed("vite-plus", here);

  expect(nameAtVersion(installed(name, here))).toBe(nameAtVersion(installed(name, vitePlus.url)));
});

test("a Consumer App's oxlint must be the exact one Vite+ ships, unless it runs Vite+'s own", () => {
  const { version } = installed("oxlint", installed("vite-plus", here).url);
  const manifest: unknown = JSON.parse(readFileSync(new URL("package.json", here), "utf8"));

  expect(manifest).toMatchObject({
    peerDependencies: { oxlint: version },
    peerDependenciesMeta: { oxlint: { optional: true } },
  });
});
