import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { sectionOf } from "#src/markdown.ts";
import { listedDocs } from "#src/primitives.ts";

/** The directories whose subdirectories are the workspace's Packages and Tools. */
const unitRoots = ["packages", "tools"];

/** The directory beside a unit's `package.json` that holds the skills it ships. */
const skillsDir = "skills";

export type Problem = {
  /** The skill file, from the repository's root. */
  file: string;
  anchor: string;
  reason: "stale" | "no-section" | "unlisted" | "unpaired";
};

/** A part: a README section between `<!-- README.md#<anchor> -->` and `<!-- /README.md#<anchor> -->`. */
const PART = /<!-- README\.md#(\S+) -->\n([\s\S]*?)<!-- \/README\.md#\1 -->/g;

/** Either marker of a part. */
const MARKER = /<!-- \/?README\.md#(\S+) -->/g;

type SkillFile = {
  /** From the repository's root. */
  path: string;
  /** The unit's directory, from the repository's root. */
  unit: string;
};

function skillFiles(root: string): SkillFile[] {
  return unitRoots.flatMap((unitRoot) => {
    const parent = join(root, unitRoot);
    if (!existsSync(parent)) {
      return [];
    }
    return readdirSync(parent, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .flatMap((entry) => {
        const unit = join(unitRoot, entry.name);
        const dir = join(root, unit, skillsDir);
        if (!existsSync(dir)) {
          return [];
        }
        return readdirSync(dir, { recursive: true, encoding: "utf8" })
          .filter((path) => path.endsWith(".md"))
          .toSorted()
          .map((path) => ({ path: join(unit, skillsDir, path), unit }));
      });
  });
}

/** The skill file with each part written from its README section, and what stays wrong with it. */
function renderParts(
  root: string,
  listed: Set<string>,
  file: SkillFile,
): { content: string; problems: Problem[] } {
  const readmePath = join(file.unit, "README.md");
  const readme = readFileSync(join(root, readmePath), "utf8");
  const content = readFileSync(join(root, file.path), "utf8");
  const problems: Problem[] = Array.from(
    content.replaceAll(PART, "").matchAll(MARKER),
    ([, anchor = ""]) => ({ file: file.path, anchor, reason: "unpaired" }),
  );
  const generated = content.replaceAll(PART, (part, anchor: string, body: string) => {
    if (!listed.has(`${readmePath}#${anchor}`)) {
      problems.push({ file: file.path, anchor, reason: "unlisted" });
      return part;
    }
    const section = sectionOf(readme, anchor);
    if (section === undefined) {
      problems.push({ file: file.path, anchor, reason: "no-section" });
      return part;
    }
    const expected = `\n${section}\n\n`;
    if (body !== expected) {
      problems.push({ file: file.path, anchor, reason: "stale" });
    }
    return `<!-- README.md#${anchor} -->\n${expected}<!-- /README.md#${anchor} -->`;
  });
  return { content: generated, problems };
}

/** What is wrong with each part of each skill the units under `root` ship. */
export function checkSkillSections(root: string): Problem[] {
  const listed = listedDocs(root);
  return skillFiles(root).flatMap((file) => renderParts(root, listed, file).problems);
}

/** Writes each part from its README section; returns what writing cannot fix. */
export function updateSkillSections(root: string): Problem[] {
  const listed = listedDocs(root);
  return skillFiles(root).flatMap((file) => {
    const { content, problems } = renderParts(root, listed, file);
    writeFileSync(join(root, file.path), content);
    return problems.filter((problem) => problem.reason !== "stale");
  });
}
