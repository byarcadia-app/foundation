import { expect, test } from "vite-plus/test";

import { checkInstallCommands } from "#src/install-commands.ts";
import { repository, setup, write } from "#test/fixture.ts";

test("a README that installs an Expo SDK module with `pnpm add` fails, naming the line and module", () => {
  const root = repository();
  write(root, "packages/a/README.md", setup("pnpm add @fixture/a expo-haptics zod"));

  expect(checkInstallCommands(root)).toEqual([
    { file: "packages/a/README.md", line: 6, modules: ["expo-haptics"] },
  ]);
});

test("`pnpm expo install` of an Expo SDK module, and `pnpm add` of anything else, pass", () => {
  const root = repository();
  write(
    root,
    "packages/a/README.md",
    setup(
      "pnpm add @fixture/a @sentry/react-native react-native-expo-image zod",
      "pnpm expo install expo-haptics expo-notifications",
    ),
  );

  expect(checkInstallCommands(root)).toEqual([]);
});

test("only a command counts: prose is not one, and a command ends at `&&`, `;` or `|`", () => {
  const root = repository();
  write(
    root,
    "packages/a/README.md",
    [
      "# @fixture/a",
      "",
      "Run pnpm add zod, then route with expo-router.",
      "",
      "```bash",
      "pnpm add zod && pnpm expo install expo-haptics",
      "pnpm add zod | tee log; pnpm expo install expo-device",
      "```",
      "",
      "Then `pnpm add zod; pnpm expo install expo-device`.",
      "",
    ].join("\n"),
  );

  expect(checkInstallCommands(root)).toEqual([]);
});

test("each spelling pnpm takes for an add counts, and a module is named without its version", () => {
  const root = repository();
  write(
    root,
    "packages/a/README.md",
    setup(
      "pnpm i expo-a",
      "pnpm install expo-b",
      "pnpm --filter app add expo-c",
      "pnpm -F app add expo-d",
      `pnpm  add "expo-e" 'expo-f@~1.0.0'`,
      "pnpm add @fixture/a \\",
      "  expo-g",
    ),
  );

  expect(checkInstallCommands(root)).toEqual([
    { file: "packages/a/README.md", line: 6, modules: ["expo-a"] },
    { file: "packages/a/README.md", line: 7, modules: ["expo-b"] },
    { file: "packages/a/README.md", line: 8, modules: ["expo-c"] },
    { file: "packages/a/README.md", line: 9, modules: ["expo-d"] },
    { file: "packages/a/README.md", line: 10, modules: ["expo-e", "expo-f"] },
    { file: "packages/a/README.md", line: 11, modules: ["expo-g"] },
  ]);
});

test("a skill the Package ships is held to the same rule", () => {
  const root = repository();
  write(root, "packages/a/README.md", setup("pnpm add @fixture/a"));
  write(
    root,
    "packages/a/skills/fixture-a/SKILL.md",
    "# Skill\n\n1. Install it: `pnpm add @fixture/a expo-store-review`.\n",
  );

  expect(checkInstallCommands(root)).toEqual([
    { file: "packages/a/skills/fixture-a/SKILL.md", line: 3, modules: ["expo-store-review"] },
  ]);
});

test("a Tool's README is held to the same rule, since a Tool takes a Package's steps", () => {
  const root = repository();
  write(root, "tools/b/README.md", setup("pnpm add -D @fixture/b expo-modules-core"));

  expect(checkInstallCommands(root)).toEqual([
    { file: "tools/b/README.md", line: 6, modules: ["expo-modules-core"] },
  ]);
});
