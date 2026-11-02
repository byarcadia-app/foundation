import { checkAdrConsequences } from "#src/adr-consequences.ts";
import type { Problem } from "#src/adr-consequences.ts";

const usage = "Usage: pnpm adr-consequences";

const code = (name: string): string => `\`${name}\``;

function list(names: string[]): string {
  const codes = names.map(code);
  const last = codes.pop() ?? "";
  return codes.length > 0 ? `${codes.join(", ")} and ${last}` : last;
}

function message({ file, line, subject, others }: Problem): string {
  return subject === undefined
    ? `${file}:${line}: a shared Consequences bullet opens a sentence with ${list(others)}. Move each such sentence to the bullet about its Package.`
    : `${file}:${line}: the Consequences bullet about ${code(subject)} opens a sentence with ${list(others)} too. Give each Package a bullet of its own that opens with its name.`;
}

function run(args: string[]): number {
  if (args.length > 0) {
    console.error(usage);
    return 2;
  }
  const problems = checkAdrConsequences(process.cwd());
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
