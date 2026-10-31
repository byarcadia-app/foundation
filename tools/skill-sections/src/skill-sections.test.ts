import { expect, test } from "vite-plus/test";

import { checkSkillSections, updateSkillSections } from "#src/skill-sections.ts";
import { primitives, read, repository, write } from "#test/fixture.ts";

const skill = "packages/a/skills/fixture-a/SKILL.md";

const readme = (errors: string): string =>
  `# @fixture/a\n\nIntro.\n\n## Errors\n\n${errors}\n\n## License\n\nMIT\n`;

const part = (body: string): string =>
  `<!-- README.md#errors -->\n\n${body}\n\n<!-- /README.md#errors -->`;

test("a part the README changed under fails the check until the update writes it again", () => {
  const root = repository();
  primitives(root, "packages/a/README.md#errors");
  write(root, "packages/a/README.md", readme("Old text."));
  write(root, skill, `# Skill\n\n${part("## Errors\n\nOld text.")}\n\nOwn text.\n`);
  expect(checkSkillSections(root)).toEqual([]);

  write(root, "packages/a/README.md", readme("New text."));

  expect(checkSkillSections(root)).toEqual([{ file: skill, anchor: "errors", reason: "stale" }]);
  expect(updateSkillSections(root)).toEqual([]);
  expect(read(root, skill)).toBe(`# Skill\n\n${part("## Errors\n\nNew text.")}\n\nOwn text.\n`);
  expect(checkSkillSections(root)).toEqual([]);
});

test("a part whose anchor names no heading of the README fails, and the update leaves it", () => {
  const root = repository();
  primitives(root, "packages/a/README.md#errors");
  write(root, "packages/a/README.md", "# @fixture/a\n\n## Error codes\n\nText.\n");
  const content = `# Skill\n\n${part("## Errors\n\nText.")}\n`;
  write(root, skill, content);

  const problem = { file: skill, anchor: "errors", reason: "no-section" };
  expect(checkSkillSections(root)).toEqual([problem]);
  expect(updateSkillSections(root)).toEqual([problem]);
  expect(read(root, skill)).toBe(content);
});

test("a part from a section no Primitive's docs name fails, and the update leaves it", () => {
  const root = repository();
  primitives(root, "packages/a/README.md", "packages/b/README.md#errors");
  write(root, "packages/a/README.md", readme("New text."));
  const content = `# Skill\n\n${part("## Errors\n\nOld text.")}\n`;
  write(root, skill, content);

  const problem = { file: skill, anchor: "errors", reason: "unlisted" };
  expect(checkSkillSections(root)).toEqual([problem]);
  expect(updateSkillSections(root)).toEqual([problem]);
  expect(read(root, skill)).toBe(content);
});

test("a section holds its subsections up to the next heading of its level, by GitHub's anchor", () => {
  const root = repository();
  primitives(root, "packages/a/README.md#hooks", "packages/a/README.md#usething-its-hook");
  const hook = "### `useThing`, its hook\n\nText.";
  const hooks = `## Hooks\n\n\`\`\`sh\n# a comment, not a heading\n\`\`\`\n\n${hook}`;
  write(root, "packages/a/README.md", `# @fixture/a\n\n${hooks}\n\n## Errors\n\nText.\n`);
  write(
    root,
    skill,
    "<!-- README.md#hooks -->\n<!-- /README.md#hooks -->\n\n" +
      "<!-- README.md#usething-its-hook -->\n<!-- /README.md#usething-its-hook -->\n",
  );

  expect(updateSkillSections(root)).toEqual([]);
  expect(read(root, skill)).toBe(
    `<!-- README.md#hooks -->\n\n${hooks}\n\n<!-- /README.md#hooks -->\n\n` +
      `<!-- README.md#usething-its-hook -->\n\n${hook}\n\n<!-- /README.md#usething-its-hook -->\n`,
  );
});

test("a marker without its pair fails, so a mistyped one never leaves a part unchecked", () => {
  const root = repository();
  primitives(root, "packages/a/README.md#errors", "packages/a/README.md#license");
  write(root, "packages/a/README.md", readme("Text."));
  write(
    root,
    skill,
    "<!-- README.md#errors -->\n\n## Errors\n\nText.\n\n<!-- /README.md#error -->\n\n" +
      "<!-- README.md#license-->\n\n## License\n\nMIT\n\n<!-- /README.md#license -->\n",
  );

  expect(checkSkillSections(root)).toEqual([
    { file: skill, anchor: "errors", reason: "unpaired" },
    { file: skill, anchor: "error", reason: "unpaired" },
    { file: skill, anchor: "license", reason: "unpaired" },
  ]);
});
