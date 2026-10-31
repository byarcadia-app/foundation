import { checkSkillSections, updateSkillSections } from "#src/skill-sections.ts";
import type { Problem } from "#src/skill-sections.ts";

const usage = "Usage: pnpm skill-sections [--update]";

function message({ file, anchor, reason }: Problem): string {
  const part = `${file}: its part from README.md#${anchor}`;
  switch (reason) {
    case "stale": {
      return `${part} differs from that README section. Edit the README, not the part, then run \`pnpm skill-sections --update\`.`;
    }
    case "no-section": {
      return `${part} names no heading of the README. Point it at a heading the README has.`;
    }
    case "unlisted": {
      return `${part} copies a section no Primitive's docs name. Point it at a section .ai/primitives.json lists, or list that one.`;
    }
    case "unpaired": {
      return `${file}: a README.md#${anchor} marker has no pair. Open a part with \`<!-- README.md#<anchor> -->\` and close it with \`<!-- /README.md#<anchor> -->\`, each on its own line.`;
    }
  }
}

function run(args: string[]): number {
  if (args.length > 1 || (args.length === 1 && args[0] !== "--update")) {
    console.error(usage);
    return 2;
  }
  const root = process.cwd();
  const problems = args[0] === "--update" ? updateSkillSections(root) : checkSkillSections(root);
  for (const problem of problems) {
    console.error(message(problem));
  }
  return problems.length > 0 ? 1 : 0;
}

try {
  process.exitCode = run(process.argv.slice(2));
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
