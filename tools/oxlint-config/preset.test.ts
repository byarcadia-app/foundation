import { expect, test } from "vite-plus/test";

import oxlintConfig from "./src/index.ts";
import {
  consumerApp,
  diagnosticsIn,
  findings,
  findingsIn,
  oxlintConfigMts,
  resolvedRules,
  viteConfig,
  withoutPreset,
} from "./test/consumer-app.ts";

function byName(a: string, b: string): number {
  return a.localeCompare(b);
}

test("a `correctness` rule fails", () => {
  const index = "export function stop(): void {\n  debugger;\n}\n";

  expect(findings({ "index.ts": index })).toEqual(["eslint(no-debugger)"]);
});

test("a `suspicious` rule fails, which oxlint leaves off by default", () => {
  const index = 'export const greeting = "Hello, " + "world";\n';

  expect(findings({ "index.ts": index })).toEqual(["eslint(no-useless-concat)"]);
});

test("an explicit `any` fails, which no category turns on", () => {
  const index = "export function echo(value: any): string {\n  return String(value);\n}\n";

  expect(findings({ "index.ts": index })).toEqual(["typescript(no-explicit-any)"]);
});

test("a type-aware rule fails under `--type-aware`, and only there", () => {
  const index = [
    'type Mode = "light" | "dark";',
    "",
    "export function label(mode: Mode): string {",
    "  switch (mode) {",
    '    case "light":',
    '      return "Light";',
    "  }",
    '  return "Unknown";',
    "}",
    "",
  ].join("\n");

  expect(findings({ "index.ts": index }, ["--type-aware"])).toEqual([
    "typescript(switch-exhaustiveness-check)",
  ]);
  expect(findings({ "index.ts": index })).toEqual([]);
});

// A component that runs `body` before it renders `<Text>`.
function component(body: string[]): string {
  return [
    'import { useEffect, useState } from "react";',
    'import { Text } from "react-native";',
    "",
    "export function Greeting({ name }: { name: string }) {",
    ...body.map((line) => `  ${line}`),
    "",
    "  return <Text>{name}</Text>;",
    "}",
    "",
  ].join("\n");
}

test("a React Compiler check fails: state set in an effect", () => {
  const greeting = component([
    "const [seen, setSeen] = useState(false);",
    "useEffect(() => {",
    "  setSeen(true);",
    "}, []);",
    "console.log(seen);",
  ]);

  expect(findings({ "greeting.tsx": greeting })).toEqual(["react(set-state-in-effect)"]);
});

test("state an effect derives from props fails, as the React Compiler reports it", () => {
  const greeting = component([
    'const [text, setText] = useState("");',
    "useEffect(() => {",
    "  setText(`Hello, ${name}`);",
    "}, [name]);",
    "console.log(text);",
  ]);

  expect(findings({ "greeting.tsx": greeting })).toEqual([
    "react(no-deriving-state-in-effects)",
    "react(set-state-in-effect)",
  ]);
});

test("a React rule disabled inside a component fails, as the React Compiler reports the same fault", () => {
  const greeting = component([
    "const [count] = useState(0);",
    "useEffect(() => {",
    "  console.log(count);",
    "  // oxlint-disable-next-line react/exhaustive-deps",
    "}, []);",
  ]);

  expect(findings({ "greeting.tsx": greeting })).toEqual(["react(exhaustive-effect-dependencies)"]);
});

test("a disable directive that disables nothing fails", () => {
  const index = "// oxlint-disable-next-line no-debugger\nexport const answer = 42;\n";

  expect(findings({ "index.ts": index })).toEqual([
    "Unused oxlint-disable directive (no problems were reported).",
  ]);
});

test("an unused parameter named with `_` passes", () => {
  const index =
    "export function handle(value: number, _event: string): number {\n  return value;\n}\n";

  expect(findings({ "index.ts": index })).toEqual([]);
});

test("a reducer that spreads its accumulator fails", () => {
  const index =
    "export const all = (values: string[][]): string[] =>\n  values.reduce<string[]>((found, value) => [...found, ...value], []);\n";

  expect(findings({ "index.ts": index })).toEqual(["oxc(no-accumulating-spread)"]);
});

// A test file of vitest that imports `names` and holds `tests`.
function testFile(names: string, tests: string[]): string {
  return [`import { ${names} } from "vitest";`, "", ...tests, ""].join("\n");
}

const vitestLocks: [rule: string, test: string][] = [
  ["vitest(no-focused-tests)", 'it.only("adds", () => {\n  expect(1).toBe(1);\n});'],
  ["vitest(no-disabled-tests)", 'it.skip("adds", () => {\n  expect(1).toBe(1);\n});'],
  [
    "vitest(valid-expect)",
    'it("loads", async () => {\n  expect(Promise.resolve(1)).resolves.toBe(1);\n});',
  ],
];

test.each(vitestLocks)("%s fails in a test file", (rule, source) => {
  expect(findings({ "index.test.ts": testFile("expect, it", [source]) })).toEqual([rule]);
});

test("a message, an `expect…` helper, an untyped mock and a conditional `expect` pass", () => {
  const source = testFile("describe, expect, it, vi", [
    "declare const message: string;",
    "declare const expectEmpty: () => void;",
    'describe("add", () => {',
    '  it("takes a message", () => {',
    "    expect(1, message).toBe(1);",
    "  });",
    '  it("asserts through a helper", () => {',
    "    expectEmpty();",
    "  });",
    '  it("mocks", () => {',
    "    const spy = vi.fn();",
    "    if (spy.mock.calls.length === 0) {",
    "      expect(spy).not.toHaveBeenCalled();",
    "    }",
    "  });",
    "});",
  ]);

  expect(findings({ "index.test.ts": source })).toEqual([]);
});

const toSorted = "export const sorted = [3, 1, 2].toSorted((a, b) => a - b);\n";

test("`toSorted` fails in app code, since Hermes lacks it", () => {
  const [found] = diagnosticsIn(consumerApp({ "src/index.ts": toSorted }), oxlintConfigMts, [
    "src",
  ]);

  expect(found?.code).toBe("eslint(no-restricted-properties)");
  expect(found?.help).toContain("ships lacks `toSorted`");
});

test.each(["index.test.ts", "index.test.tsx", "test/fake.ts"])(
  "`toSorted` passes in `%s`, which runs in Node",
  (file) => {
    expect(findings({ [file]: toSorted })).toEqual([]);
  },
);

test("the `StyleSheet.create` ban holds in a test file", () => {
  const source =
    'import { StyleSheet } from "react-native";\n\nexport const styles = StyleSheet.create({});\n';

  expect(findings({ "index.test.ts": source })).toEqual(["eslint(no-restricted-properties)"]);
});

test("`toReversed`, `toSpliced` and `with` pass, since Hermes has them", () => {
  const index = "export const copy = [1, 2].toReversed().toSpliced(0, 1).with(0, 3);\n";

  expect(findings({ "index.ts": index })).toEqual([]);
});

test("a copy sorted in place passes, since Hermes lacks `toSorted`", () => {
  const index = "export const sorted = [3, 1, 2].slice().sort((a, b) => a - b);\n";

  expect(findings({ "index.ts": index }, ["--type-aware"])).toEqual([]);
});

test("a type assertion passes: the cast policy is anti-slop's, beside the preset", () => {
  const index = [
    'type Mode = "light" | "dark";',
    "",
    "export function mode(stored: string): Mode {",
    "  return stored as Mode;",
    "}",
    "",
  ].join("\n");

  expect(findings({ "index.ts": index }, ["--type-aware"])).toEqual([]);
});

test("oxlint knows each rule the preset lists, and each sets a level or options of its own", () => {
  const { plugins, categories, rules = {} } = oxlintConfig;
  const fromPreset = resolvedRules(oxlintConfigMts);
  const fromCategories = resolvedRules(withoutPreset({ plugins, categories }));
  const changed = [...new Set([...fromPreset.keys(), ...fromCategories.keys()])]
    .filter((rule) => (fromPreset.get(rule) ?? "allow") !== (fromCategories.get(rule) ?? "allow"))
    // A config names the plugin `jsx-a11y`, and `--print-config` prints it as `jsx_a11y`.
    .map((rule) => rule.replace(/^jsx_a11y\//, "jsx-a11y/"));

  // A rule its category already sets to `error` is listed only for the options it takes.
  const optionsOnly = Object.entries(rules)
    .filter(([rule, entry]) => Array.isArray(entry) && entry.length > 1 && !changed.includes(rule))
    .map(([rule]) => rule);

  expect([...changed, ...optionsOnly].toSorted(byName)).toEqual(
    Object.keys(rules).toSorted(byName),
  );
});

test("the app's JS plugins, its ignores and when type-aware rules run stay the app's to set", () => {
  expect(oxlintConfig).not.toHaveProperty("jsPlugins");
  expect(oxlintConfig).not.toHaveProperty("ignorePatterns");
  expect(oxlintConfig).not.toHaveProperty(["options", "typeAware"]);
  expect(oxlintConfig).not.toHaveProperty(["options", "typeCheck"]);
});

test.each([oxlintConfigMts, viteConfig])(
  "an app that extends the preset in `$configFile` lints by it",
  (setup) => {
    const index = [
      "export function greet(name: any): string {",
      "  debugger;",
      '  return "Hello, " + "world, " + String(name);',
      "}",
      "",
    ].join("\n");

    expect(findings({ "index.ts": index }, [], setup).toSorted(byName)).toEqual([
      "eslint(no-debugger)",
      "eslint(no-useless-concat)",
      "typescript(no-explicit-any)",
    ]);
  },
);

// `--type-check` runs TypeScript over the files it lints, as Foundation's lint replaces `tsc`.
test.each([oxlintConfigMts, viteConfig])(
  "`$configFile` takes the preset with no cast, and type-checks",
  (setup) => {
    const root = consumerApp({}, setup);

    expect(findingsIn(root, setup, ["--type-aware", "--type-check", setup.configFile])).toEqual([]);
  },
);

// Each rule that locks a practice the code already keeps: the source breaks that rule alone.
const locks: [rule: string, files: Record<string, string>][] = [
  [
    "typescript(no-non-null-assertion)",
    { "index.ts": "export const first = (values: string[]): string => values[0]!;\n" },
  ],
  [
    "typescript(ban-ts-comment)",
    { "index.ts": "// @ts-ignore\nexport const answer: number = 42;\n" },
  ],
  ["typescript(no-unsafe-function-type)", { "index.ts": "export type Handler = Function;\n" }],
  [
    "typescript(consistent-indexed-object-style)",
    { "index.ts": "export type Counts = { [name: string]: number };\n" },
  ],
  [
    "typescript(no-import-type-side-effects)",
    {
      "index.ts": 'import { type Shape } from "./shape.ts";\n\nexport type Copy = Shape;\n',
      "shape.ts": "export type Shape = { sides: number };\n",
    },
  ],
  [
    "typescript(consistent-type-definitions)",
    { "index.ts": "export interface Shape {\n  sides: number;\n}\n" },
  ],
  ["unicorn(filename-case)", { "BadName.ts": "export const answer = 42;\n" }],
  [
    "react(jsx-no-constructed-context-values)",
    {
      "index.tsx": [
        'import { createContext } from "react";',
        "",
        "const Theme = createContext({ dark: false });",
        "",
        "export function Provider({ children }: { children: string }) {",
        "  return <Theme value={{ dark: true }}>{children}</Theme>;",
        "}",
        "",
      ].join("\n"),
    },
  ],
  [
    "eslint(max-params)",
    {
      "index.ts":
        "export function area(a: number, b: number, c: number, d: number): number {\n  return a * b * c * d;\n}\n",
    },
  ],
];

test.each(locks)("%s fails", (rule, files) => {
  expect(findings(files)).toEqual([rule]);
});

test("a hook called under a condition fails, as `rules-of-hooks` and the React Compiler report it", () => {
  const index = [
    'import { useState } from "react";',
    "",
    "export function useMaybe(flag: boolean): number {",
    "  if (flag) {",
    "    return useState(0)[0];",
    "  }",
    "  return 0;",
    "}",
    "",
  ].join("\n");

  expect(findings({ "index.ts": index }).toSorted(byName)).toEqual([
    "react-hooks(rules-of-hooks)",
    "react(hooks)",
  ]);
});

test("a function of three parameters and a type alias pass", () => {
  const index = [
    "export type Box = { sides: number };",
    "export function volume(a: number, b: number, c: number): number {",
    "  return a * b * c;",
    "}",
    "",
  ].join("\n");

  expect(findings({ "index.ts": index })).toEqual([]);
});

// A value of type `any` that reaches an assignment, a return, an argument, a call and a member
// access, as `JSON.parse` hands one over.
const looseValue = [
  'const loose = JSON.parse("{}");',
  "export function name(): string {",
  "  return loose.name;",
  "}",
  "export const run = loose.run();",
  "export const biggest = Math.max(loose);",
  "",
].join("\n");

test("the `no-unsafe-*` family fails under `--type-aware`", () => {
  const codes = [...new Set(findings({ "index.ts": looseValue }, ["--type-aware"]))];

  expect(codes.toSorted(byName)).toEqual([
    "typescript(no-unsafe-argument)",
    "typescript(no-unsafe-assignment)",
    "typescript(no-unsafe-call)",
    "typescript(no-unsafe-member-access)",
    "typescript(no-unsafe-return)",
  ]);
});

test("the `no-unsafe-*` family is off in a test file", () => {
  expect(findings({ "index.test.ts": looseValue }, ["--type-aware"])).toEqual([]);
});
