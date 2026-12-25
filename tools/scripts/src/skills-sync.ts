import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { join } from "node:path";

import * as z from "zod/mini";

const SkillsLock = z.object({
  skills: z.record(
    z.string(),
    z.object({
      via: z.nullish(z.string()),
      sourceType: z.optional(z.string()),
    }),
  ),
});

/**
 * Removes each skill under `.agents/skills/` that `skills-lock.json` records as pulled in through
 * another skill (`via`) and not from `node_modules`, so `skills sync` fetches it again at the
 * commit its source pins. Returns the names it removed.
 */
export function pruneFetchedSkills(root: string): string[] {
  const lockPath = join(root, "skills-lock.json");
  const skillsDir = join(root, ".agents", "skills");
  if (!existsSync(lockPath) || !existsSync(skillsDir)) {
    return [];
  }
  const { skills } = SkillsLock.parse(JSON.parse(readFileSync(lockPath, "utf8")));
  const removed: string[] = [];
  for (const name of readdirSync(skillsDir)) {
    const entry = Object.hasOwn(skills, name) ? skills[name] : undefined;
    if (entry?.via != null && entry.sourceType !== "node_modules") {
      rmSync(join(skillsDir, name), { recursive: true });
      removed.push(name);
    }
  }
  return removed;
}

/**
 * `bascripts skills sync`: in CI it first prunes the fetched skills, then runs the app's own
 * `skills sync` for the `@byarcadia-app/*` skills.
 */
export function skillsSync(root: string): number {
  if (process.env.CI) {
    for (const name of pruneFetchedSkills(root)) {
      console.log(`skills: removed ${name}`);
    }
  }
  const result = spawnSync(
    join(root, "node_modules", ".bin", "skills"),
    [
      "sync",
      "-a",
      "claude-code",
      "-y",
      "--no-frozen-lockfile",
      "--no-gitignore",
      "--include",
      "@byarcadia-app/*",
    ],
    { cwd: root, stdio: "inherit", env: { ...process.env, DISABLE_TELEMETRY: "1" } },
  );
  if (result.error) {
    throw new Error(`cannot run \`skills\` from node_modules/.bin: ${result.error.message}`);
  }
  return result.status ?? 1;
}
