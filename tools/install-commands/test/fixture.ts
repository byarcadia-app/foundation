import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

import { onTestFinished } from "vite-plus/test";

export function write(root: string, path: string, content: string): void {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), content);
}

/** An empty directory standing in for the repository, removed once the test finishes. */
export function repository(): string {
  const root = mkdtempSync(join(tmpdir(), "install-commands-"));
  onTestFinished(() => {
    rmSync(root, { recursive: true, force: true });
  });
  return root;
}

/** A Package README whose Setup runs `commands`, one per line, in a bash block. */
export function setup(...commands: string[]): string {
  return `# @fixture/a\n\n## Setup\n\n\`\`\`bash\n${commands.join("\n")}\n\`\`\`\n`;
}
