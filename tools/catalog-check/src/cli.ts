import { checkCatalog } from "./catalog-check.ts";

const usage = "Usage: pnpm catalog-check";

function run(args: string[]): number {
  if (args.length > 0) {
    console.error(usage);
    return 2;
  }
  const problems = checkCatalog(process.cwd());
  for (const problem of problems) {
    console.error(problem);
  }
  return problems.length > 0 ? 1 : 0;
}

try {
  process.exitCode = run(process.argv.slice(2));
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
