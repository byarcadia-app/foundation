import { describe, expect, test } from "vite-plus/test";

import { app, bundle, run, write } from "#test/fixture.ts";

describe("locale-keys", () => {
  test("names a key nothing in src/ reads, and passes once it is gone", () => {
    const root = app({ "app/home.tsx": 'export const title = t("home.title");\n' });
    bundle(root, "en/translation.json", { home: { title: "Home", subtitle: "Welcome" } });

    const failed = run(root);
    expect(failed.status).toBe(1);
    expect(failed.stderr).toContain(
      "locale-keys: home.subtitle is read by nothing in src/ (en/translation.json).",
    );
    expect(failed.stderr).not.toContain("home.title");

    bundle(root, "en/translation.json", { home: { title: "Home" } });
    const passed = run(root);
    expect(passed.stderr).toBe("");
    expect(passed.stdout).toBe(
      "locale-keys: 1 key(s) in 1 bundle(s), each read from src/ (0 template reader(s)).\n",
    );
    expect(passed.status).toBe(0);
  });

  test("reads a key through its plural base and through a template that starts with a namespace", () => {
    const root = app({
      "app/list.tsx": [
        'export const count = t("list.items", { count: 2 });',
        "export const path = (id: string) => t(`onboarding.paths.${id}.title`);",
        "export const prefixed = (prefix: string) => t(`${prefix}.name`);",
        "",
      ].join("\n"),
    });
    bundle(root, "en/translation.json", {
      list: { items_one: "{{count}} item", items_other: "{{count}} items" },
      onboarding: { paths: { calm: { title: "Calm", body: "Breathe" } } },
      tags: { name: "Tags" },
    });

    const { status, stderr } = run(root);
    expect(stderr.split("\n")).toStrictEqual([
      "locale-keys: onboarding.paths.calm.body is read by nothing in src/ (en/translation.json).",
      "locale-keys: tags.name is read by nothing in src/ (en/translation.json).",
      "locale-keys: 2 key(s) nothing reads; delete them as text, never through a JSON round-trip.",
      "locale-keys: a key built at runtime is read only when its template starts with the namespace: `knowledge.exercises.${id}.name`, never `${prefix}.name`.",
      "",
    ]);
    expect(status).toBe(1);
  });

  test("reads no key from a declaration, such as the types i18next-cli generates", () => {
    const root = app({
      "app/home.tsx": 'export const title = t("home.title");\n',
      "types/resources.d.ts": 'export type Keys = "home.title" | "home.subtitle";\n',
    });
    bundle(root, "en/translation.json", { home: { title: "Home", subtitle: "Welcome" } });

    const { status, stderr } = run(root);
    expect(stderr).toContain("locale-keys: home.subtitle is read by nothing in src/");
    expect(status).toBe(1);
  });

  test("fails on a source file it cannot parse, whose literals it would miss", () => {
    const root = app({
      "app/home.tsx": 'export const title = t("home.title");\n',
      "app/broken.ts": "export const = ;\n",
    });
    bundle(root, "en/translation.json", { home: { title: "Home" } });

    const { status, stderr } = run(root);
    expect(stderr).toMatch(/^locale-keys: `src\/app\/broken\.ts` does not parse: .+\n$/);
    expect(status).toBe(1);
  });

  test.each([
    ["no `src/localization`", (): void => {}],
    [
      "no bundle in `src/localization`",
      (root: string): void => {
        write(root, "src/localization/en/README.md", "Bundles go here.\n");
      },
    ],
  ])("fails on an app with %s", (_, arrange) => {
    const root = app({ "app/home.tsx": 'export const title = t("home.title");\n' });
    arrange(root);

    const { status, stderr } = run(root);
    expect(stderr).toBe(
      "locale-keys: `src/localization` holds no bundle, `<language>/<namespace>.json`; run locale-keys at the root of an app that keeps its bundles there.\n",
    );
    expect(status).toBe(1);
  });

  test.each([
    [
      "is not JSON",
      "{ home: }",
      /^locale-keys: `src\/localization\/en\/translation\.json` is not JSON: .+\n$/,
    ],
    [
      "is a list",
      '["Home"]',
      /^locale-keys: `src\/localization\/en\/translation\.json` holds no object of keys\.\n$/,
    ],
    [
      "holds a number",
      '{ "home": { "title": "Home", "count": 3 } }',
      /^locale-keys: `src\/localization\/en\/translation\.json` holds neither text nor nested keys at `home\.count`\.\n$/,
    ],
  ])("fails on a bundle that %s", (_, content, message) => {
    const root = app({ "app/home.tsx": 'export const title = t("home.title");\n' });
    write(root, "src/localization/en/translation.json", content);

    const { status, stderr } = run(root);
    expect(stderr).toMatch(message);
    expect(status).toBe(1);
  });

  test("prints its usage, and exits with 2, on any argument", () => {
    const root = app();

    const { status, stderr } = run(root, "--fix");
    expect(stderr).toBe("Usage: locale-keys\n");
    expect(status).toBe(2);
  });

  test("checks every bundle, and names each one that holds an unread key", () => {
    const root = app({ "app/home.tsx": 'export const title = t("home.title");\n' });
    bundle(root, "en/translation.json", { home: { title: "Home" } });
    bundle(root, "pl/translation.json", { home: { title: "Start", subtitle: "Witaj" } });
    bundle(root, "pl/settings.json", { home: { subtitle: "Witaj" } });

    const { status, stderr } = run(root);
    expect(stderr).toContain(
      "locale-keys: home.subtitle is read by nothing in src/ (pl/settings.json, pl/translation.json).",
    );
    expect(status).toBe(1);
  });
});
