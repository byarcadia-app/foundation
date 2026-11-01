import { checkInstallCommands } from "#src/install-commands.ts";
import type { Problem } from "#src/install-commands.ts";

const usage = "Usage: pnpm install-commands";

function message({ file, line, modules }: Problem): string {
  return `${file}:${line}: installs ${modules.join(", ")} with \`pnpm add\`. Install an Expo SDK module with \`pnpm expo install\`, so its version follows the app's Expo SDK.`;
}

function run(args: string[]): number {
  if (args.length > 0) {
    console.error(usage);
    return 2;
  }
  const problems = checkInstallCommands(process.cwd());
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
