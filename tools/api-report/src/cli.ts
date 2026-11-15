import { runCli } from "@byarcadia-app/tool-shared/command";

import { checkApiReports, updateApiReports } from "./api-report.ts";
import type { Problem } from "./api-report.ts";
import { breakingNotFirst } from "./changesets.ts";
import { git } from "./git.ts";

/** The branch changesets version from (`baseBranch` in `.changeset/config.json`). */
const baseRef = "origin/main";

const usage = "Usage: pnpm api-report [--update]";

const askForChangeset = `and no changeset added or edited since then names it. Run \`pnpm changeset\` (README, "Writing a changeset").`;

function message({ unit, reason }: Problem): string {
  switch (reason) {
    case "unbuilt": {
      return `${unit}: its build emitted no declarations under dist. Run \`pnpm build\`.`;
    }
    case "no-changeset": {
      return `${unit}: its API differs from ${baseRef}, ${askForChangeset}`;
    }
    case "peers-no-changeset": {
      return `${unit}: its peerDependencies or peerDependenciesMeta differ from ${baseRef}, ${askForChangeset}`;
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

/** Whether the arguments ask to write the reports first, or `undefined` for any other list. */
function writesReports(args: string[]): boolean | undefined {
  if (args.length === 0) {
    return false;
  }
  return args.length === 1 && args[0] === "--update" ? true : undefined;
}

function run(writeReports: boolean): number {
  const root = git(process.cwd(), ["rev-parse", "--show-toplevel"]).trim();
  const unbuilt = writeReports ? updateApiReports(root) : [];
  const problems = unbuilt.length > 0 ? unbuilt : checkApiReports(root, mergeBase(root));
  for (const problem of problems) {
    console.error(message(problem));
  }
  const misplaced = breakingNotFirst(root);
  for (const path of misplaced) {
    console.error(
      `${path}: a major bump or a **Breaking:** paragraph must open the changeset with **Breaking:**.`,
    );
  }
  return problems.length + misplaced.length > 0 ? 1 : 0;
}

runCli({ usage, parse: writesReports, run });
