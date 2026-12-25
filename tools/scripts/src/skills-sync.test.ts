import { existsSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, test } from "vite-plus/test";

import { app, calls, fakeCli, logCalls, run, write } from "#test/fixture.ts";

import { pruneFetchedSkills } from "./skills-sync.ts";

const LOCK = {
  skills: {
    "byarcadia-app-dates": { source: "@byarcadia-app/dates", sourceType: "node_modules" },
    "expo-router": {
      source: "expo/skills",
      sourceType: "github",
      via: "@byarcadia-app/agent-skills",
    },
    "via-package": {
      source: "@byarcadia-app/ui",
      sourceType: "node_modules",
      via: "@byarcadia-app/agent-skills",
    },
    "own-skill": { source: "someone/skills", sourceType: "github" },
  },
};

/** An app with a lock and one folder under `.agents/skills/` for each of `names`. */
function appWithSkills(names: string[]): string {
  const root = app();
  write(root, "skills-lock.json", JSON.stringify(LOCK));
  for (const name of [...names, "unlocked"]) {
    write(root, join(".agents/skills", name, "SKILL.md"), name);
  }
  fakeCli(root, "node_modules/.bin/skills", logCalls(root, "skills"));
  return root;
}

const NAMES = ["byarcadia-app-dates", "expo-router", "via-package", "own-skill"];

describe("pruneFetchedSkills", () => {
  test("removes a skill fetched through another one, and keeps the rest", () => {
    const root = appWithSkills(NAMES);

    expect(pruneFetchedSkills(root)).toStrictEqual(["expo-router"]);
    const kept = NAMES.filter((name) => existsSync(join(root, ".agents/skills", name)));
    expect(kept).toStrictEqual(["byarcadia-app-dates", "via-package", "own-skill"]);
    expect(existsSync(join(root, ".agents/skills/unlocked"))).toBe(true);
  });

  test("has nothing to remove before the first sync", () => {
    expect(pruneFetchedSkills(app())).toStrictEqual([]);
  });

  test("names the lock when it does not hold a skills record", () => {
    const root = appWithSkills(NAMES);
    write(root, "skills-lock.json", JSON.stringify({ skills: ["expo-router"] }));

    expect(() => pruneFetchedSkills(root)).toThrow(/skills/);
  });
});

describe("bascripts skills sync", () => {
  const SYNC = [
    "sync",
    "-a",
    "claude-code",
    "-y",
    "--no-frozen-lockfile",
    "--no-gitignore",
    "--include",
    "@byarcadia-app/*",
  ];

  test("runs skills sync for the stack skills and prunes nothing outside CI", () => {
    const root = appWithSkills(NAMES);

    const { status } = run(root, ["skills", "sync"]);
    expect(calls(root, "skills")).toStrictEqual([SYNC]);
    expect(existsSync(join(root, ".agents/skills/expo-router"))).toBe(true);
    expect(status).toBe(0);
  });

  test("prunes the fetched skills in CI before it syncs", () => {
    const root = appWithSkills(NAMES);

    const { status, stdout } = run(root, ["skills", "sync"], { env: { CI: "true" } });
    expect(stdout).toBe("skills: removed expo-router\n");
    expect(existsSync(join(root, ".agents/skills/expo-router"))).toBe(false);
    expect(calls(root, "skills")).toStrictEqual([SYNC]);
    expect(status).toBe(0);
  });

  test("turns telemetry off for the skills it runs", () => {
    const root = app();
    fakeCli(
      root,
      "node_modules/.bin/skills",
      "process.exit(process.env.DISABLE_TELEMETRY === '1' ? 0 : 7);",
    );

    expect(run(root, ["skills", "sync"], { env: { DISABLE_TELEMETRY: "0" } }).status).toBe(0);
  });

  test("exits with what skills exits with", () => {
    const root = app();
    fakeCli(root, "node_modules/.bin/skills", "process.exit(3);");

    expect(run(root, ["skills", "sync"]).status).toBe(3);
  });

  test("exits 1 with a message when the app has no skills CLI", () => {
    const { status, stderr } = run(app(), ["skills", "sync"]);
    expect(stderr).toContain("bascripts: cannot run `skills`");
    expect(status).toBe(1);
  });
});
