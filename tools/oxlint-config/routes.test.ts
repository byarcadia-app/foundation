// What `routeProblems` says of an app's `src/app/`, over real layouts.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

import { expect, it, onTestFinished } from "vite-plus/test";

import { routeProblems } from "./src/testing.ts";

const app = (layouts: Record<string, string>): string => {
  const root = mkdtempSync(join(tmpdir(), "oxlint-routes-"));
  onTestFinished(() => {
    rmSync(root, { recursive: true, force: true });
  });

  for (const [file, source] of Object.entries(layouts)) {
    mkdirSync(dirname(join(root, "src/app", file)), { recursive: true });
    writeFileSync(join(root, "src/app", file), source);
  }

  return root;
};

const stack = (...screens: string[]): string =>
  `export default () => (\n  <Stack>\n${screens.join("\n")}\n  </Stack>\n);\n`;

const lineOf = (layout: string): string => `src/app/${layout} gives a detail screen`;

it.each([
  ["a name that holds the id", "dangerouslySingular={(name, params) => `${name}-${params.id}`}"],
  ["no `dangerouslySingular`", "options={{ title: 'City' }}"],
  ["`dangerouslySingular` with no function", "dangerouslySingular"],
])("passes a detail screen with %s", (_, props) => {
  const root = app({ "_layout.tsx": stack(`<Stack.Screen name="city/[id]" ${props} />`) });

  expect(routeProblems({ root })).toEqual([]);
});

it.each([
  ["no argument", "() => 'city'"],
  ["the name alone", "(name) => name"],
  ["the name alone, with its types", "(name: string): string => name"],
])("refuses a `dangerouslySingular` of a detail screen that takes %s", (_, callback) => {
  const root = app({
    "(tabs)/_layout.tsx": stack(
      `<Stack.Screen name="city/[id]" dangerouslySingular={${callback}} />`,
    ),
  });

  expect(routeProblems({ root })).toEqual([expect.stringContaining(lineOf("(tabs)/_layout.tsx"))]);
});

it("passes a screen of a route with no id, beside a detail screen", () => {
  const root = app({
    "_layout.tsx": stack(
      '<Stack.Screen name="index" dangerouslySingular={() => "index"} />',
      '<Stack.Screen name="city/[id]" />',
    ),
  });

  expect(routeProblems({ root })).toEqual([]);
});

it.each(["Tabs", "Drawer"])("refuses a detail screen of `%s` that ignores the id", (navigator) => {
  const root = app({
    "_layout.tsx": stack(`<${navigator}.Screen name="[id]" dangerouslySingular={() => "one"} />`),
  });

  expect(routeProblems({ root })).toEqual([expect.stringContaining(lineOf("_layout.tsx"))]);
});

it("reads each screen on its own, whatever its navigator", () => {
  const root = app({
    "_layout.tsx": stack(
      '<Stack.Screen name="[id]" />',
      '<Tabs.Screen name="index" dangerouslySingular={() => "index"} />',
    ),
  });

  expect(routeProblems({ root })).toEqual([]);
});

it("reads the layout of one platform", () => {
  const detail = stack('<Stack.Screen name="[id]" dangerouslySingular={() => "one"} />');

  expect(routeProblems({ root: app({ "_layout.ios.tsx": detail }) })).toEqual([
    expect.stringContaining(lineOf("_layout.ios.tsx")),
  ]);
});

it("names each layout that reuses a screen", () => {
  const detail = stack('<Stack.Screen name="[id]" dangerouslySingular={() => "one"} />');
  const root = app({ "a/_layout.tsx": detail, "b/_layout.tsx": detail });

  expect(routeProblems({ root })).toEqual([
    expect.stringContaining(lineOf("a/_layout.tsx")),
    expect.stringContaining(lineOf("b/_layout.tsx")),
  ]);
});

it("finds nothing in an app with no routes", () => {
  expect(routeProblems({ root: app({}) })).toEqual([]);
});
