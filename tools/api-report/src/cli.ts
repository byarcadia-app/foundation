import { checkApiReports, updateApiReports } from "#src/api-report.ts";
import type { Problem } from "#src/api-report.ts";
import { git } from "#src/git.ts";

/** The branch changesets version from (`baseBranch` in `.changeset/config.json`). */
const baseRef = "origin/main";

const usage = "Usage: pnpm api-report [--update]";

function message({ unit, reason }: Problem): string {
  switch (reason) {
    case "stale": {
      return `${unit}: its build emits other declarations than its api-report holds. Run \`pnpm build && pnpm api-report --update\`, review the diff and commit it.`;
    }
    case "stray": {
      return `${unit}: keeps an api-report, but it is private or has no \`build\` script. Run \`pnpm api-report --update\`, which removes it.`;
    }
    case "unbuilt": {
      return `${unit}: its build emitted no declarations under dist. Run \`pnpm build\`.`;
    }
    case "no-changeset": {
      return `${unit}: its API differs from ${baseRef}, and no changeset added or edited since then names it. Run \`pnpm changeset\` (README, "Writing a changeset").`;
    }
    case "peers-no-changeset": {
      return `${unit}: its peerDependencies or peerDependenciesMeta differ from ${baseRef}, and no changeset added or edited since then names it. Run \`pnpm changeset\` (README, "Writing a changeset").`;
    }
  }
}

function mergeBase(root: string): string {
  try {
    return git(root, ["merge-base", "HEAD", baseRef]).trim();
  } catch {
    throw new Error(
      `Cannot find where HEAD leaves ${baseRef}. Run \`git fetch origin main\`; CI checks out with \`fetch-depth: 0\`.`,
    );
  }
}

function run(args: string[]): number {
  if (args.length > 1 || (args.length === 1 && args[0] !== "--update")) {
    console.error(usage);
    return 2;
  }
  const root = git(process.cwd(), ["rev-parse", "--show-toplevel"]).trim();
  const problems =
    args[0] === "--update" ? updateApiReports(root) : checkApiReports(root, mergeBase(root));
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
