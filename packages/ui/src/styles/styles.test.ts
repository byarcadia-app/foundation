// @vitest-environment node
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, onTestFinished, test } from "vite-plus/test";

/** The Package's directory, which `pnpm pack` ships from. */
const packageDir = fileURLToPath(new URL("../../", import.meta.url));

/** Resolves a module as Uniwind resolves it, so the test compiles with Uniwind's own Tailwind. */
const fromUniwind = createRequire(createRequire(packageDir).resolve("uniwind/package.json"));

type Source = { base: string; pattern: string; negated: boolean };

type Compiler = { sources: Source[]; build: (candidates: string[]) => string };

type TailwindNode = {
  compile: (
    css: string,
    options: { base: string; onDependency: (path: string) => void },
  ) => Promise<Compiler>;
};

type TailwindOxide = { Scanner: new (options: { sources: Source[] }) => { scan: () => string[] } };

function isTailwindNode(module: unknown): module is TailwindNode {
  return (
    typeof module === "object" &&
    module !== null &&
    "compile" in module &&
    typeof module.compile === "function"
  );
}

function isTailwindOxide(module: unknown): module is TailwindOxide {
  return (
    typeof module === "object" &&
    module !== null &&
    "Scanner" in module &&
    typeof module.Scanner === "function"
  );
}

/**
 * An app beside the Package's tarball in its `node_modules`. Its `dist` holds the Package's source,
 * whose class literals the build keeps as they are; Tailwind comes from Uniwind's resolution.
 */
function appWithPackage(): string {
  const app = mkdtempSync(join(tmpdir(), "ui-styles-"));
  onTestFinished(() => {
    rmSync(app, { recursive: true, force: true });
  });

  const installed = join(app, "node_modules", "@byarcadia-app", "ui");
  mkdirSync(join(installed, "dist"), { recursive: true });
  cpSync(join(packageDir, "package.json"), join(installed, "package.json"));
  cpSync(join(packageDir, "styles.css"), join(installed, "styles.css"));
  const sources = readdirSync(join(packageDir, "src"), { withFileTypes: true, recursive: true })
    .filter((entry) => entry.isFile() && !entry.name.includes(".test."))
    .map((entry) => relative(join(packageDir, "src"), join(entry.parentPath, entry.name)));
  for (const name of sources) {
    const target = join(installed, "dist", name.replace(/\.tsx?$/, ".js"));
    mkdirSync(dirname(target), { recursive: true });
    cpSync(join(packageDir, "src", name), target);
  }

  const tailwind = dirname(fromUniwind.resolve("tailwindcss/package.json"));
  symlinkSync(tailwind, join(app, "node_modules", "tailwindcss"), "dir");
  return app;
}

/** Compiles the app's CSS entry as Uniwind's Metro transformer does: its sources, and the app's tree. */
async function compileAsUniwind(app: string, css: string): Promise<string> {
  const node: unknown = fromUniwind("@tailwindcss/node");
  const oxide: unknown = fromUniwind("@tailwindcss/oxide");
  if (!isTailwindNode(node) || !isTailwindOxide(oxide)) {
    throw new Error("Uniwind's Tailwind no longer exports `compile` and `Scanner`.");
  }
  const cssPath = join(app, "global.css");
  writeFileSync(cssPath, css);

  const compiler = await node.compile(readFileSync(cssPath, "utf8"), {
    base: dirname(cssPath),
    onDependency: () => {},
  });
  const scanner = new oxide.Scanner({
    sources: [...compiler.sources, { negated: false, pattern: "**/*", base: dirname(cssPath) }],
  });
  return compiler.build(scanner.scan());
}

describe("@byarcadia-app/ui/styles", () => {
  test("compiles the classes only the Package uses when the app's CSS imports it", async () => {
    const app = appWithPackage();

    const css = await compileAsUniwind(
      app,
      '@import "tailwindcss";\n@import "@byarcadia-app/ui/styles";\n',
    );

    expect(css).toContain(".size-11 {");
    expect(css).toContain(".size-14 {");
  });

  test("centres the lines of a button's label, which wraps as the button grows", async () => {
    const app = appWithPackage();

    const css = await compileAsUniwind(
      app,
      '@import "tailwindcss";\n@import "@byarcadia-app/ui/styles";\n',
    );

    expect(css).toMatch(/\.button__label\s*\{\s*text-align:\s*center;/);
  });

  test("leaves them out of an app that does not import it", async () => {
    const app = appWithPackage();

    const css = await compileAsUniwind(app, '@import "tailwindcss";\n');

    expect(css).not.toContain(".size-11 {");
  });
});
