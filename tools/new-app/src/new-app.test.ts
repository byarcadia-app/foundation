import { execFileSync } from "node:child_process";
import { existsSync, lstatSync, mkdirSync, readlinkSync, rmSync, statSync } from "node:fs";
import { join } from "node:path";

import { expect, test } from "vite-plus/test";

import {
  commit,
  directory,
  git,
  json,
  read,
  repository,
  starterManifest,
  write,
} from "#test/fixture.ts";

import { newApp } from "./new-app.ts";

function target(name = "daylight-arc"): string {
  return join(directory(), name);
}

test("copies the Starter of the last release, and says which release that is", () => {
  const root = repository();
  // What comes after the release tag is not released yet.
  write(root, "starter/src/later.ts", "export {};\n");
  commit(root, "2026-02-01T00:00:00Z");
  const app = target();

  const { release } = newApp(root, { path: app });

  expect(release.tags).toEqual(["@byarcadia-app/ui@0.24.0"]);
  expect(release.date).toBe("2026-01-01");
  expect(existsSync(join(app, "app.config.ts"))).toBe(true);
  expect(existsSync(join(app, "src/later.ts"))).toBe(false);
});

test("takes the newest release, by its commit", () => {
  const root = repository();
  write(root, "starter/src/later.ts", "export {};\n");
  write(root, "packages/ui/package.json", json({ name: "@byarcadia-app/ui", version: "0.25.0" }));
  commit(root, "2026-02-01T00:00:00Z");
  git(root, ["tag", "@byarcadia-app/ui@0.25.0"]);
  const app = target();

  newApp(root, { path: app });

  expect(existsSync(join(app, "src/later.ts"))).toBe(true);
  expect(read(app, "package.json")).toContain('"@byarcadia-app/ui": "0.25.0"');
});

test("writes the published versions in place of the workspace and catalog ones", () => {
  const app = target();

  newApp(repository(), { path: app });

  expect(JSON.parse(read(app, "package.json"))).toEqual({
    name: "daylight-arc",
    private: true,
    packageManager: "pnpm@12.16.0",
    dependencies: {
      "@byarcadia-app/ui": "0.24.0",
      expo: "58.0.26",
    },
    devDependencies: {
      "@byarcadia-app/agent-skills": "0.4.4",
      "@byarcadia-app/scripts": "0.8.0",
      "@types/node": "24.19.4",
      skills: "1.10.0",
    },
  });
});

test("takes the version of the release, not of the working tree", () => {
  const root = repository();
  write(root, "packages/ui/package.json", json({ name: "@byarcadia-app/ui", version: "0.25.0" }));
  commit(root, "2026-02-01T00:00:00Z");
  const app = target();

  newApp(root, { path: app });

  expect(read(app, "package.json")).toContain('"@byarcadia-app/ui": "0.24.0"');
});

test("sets the name and the bundle id wherever the Starter holds its placeholder", () => {
  const app = target();

  newApp(repository(), { path: app });

  expect(read(app, "app.config.ts")).toBe(
    'const BUNDLE_ID = "com.byarcadia.daylightarc";\nconst NAME = "Daylight Arc";\nconst slug = "daylight-arc";\n',
  );
  expect(read(app, "src/infra/storage/index.ts")).toBe(
    'const key = "@daylight-arc/color-scheme";\n',
  );
  expect(read(app, "AGENTS.md")).toBe("# Daylight Arc\n");
});

test("takes a display name and a bundle id of the dev's own", () => {
  const app = target();

  newApp(repository(), { path: app, name: "Arc's Light", bundleId: "app.example.Arc" });

  expect(read(app, "app.config.ts")).toContain('BUNDLE_ID = "app.example.Arc"');
  expect(read(app, "app.config.ts")).toContain('NAME = "Arc\'s Light"');
  expect(read(app, "app.config.ts")).toContain('slug = "daylight-arc"');
});

test("leaves the synced skills and their lock as the release holds them", () => {
  const app = target();

  newApp(repository(), { path: app });

  expect(read(app, ".agents/skills/tdd/SKILL.md")).toBe("Start from a starter test.\n");
  expect(read(app, "skills-lock.json")).toContain("a/starter");
});

test("keeps a symlink a symlink", () => {
  const app = target();

  newApp(repository(), { path: app });

  expect(lstatSync(join(app, "CLAUDE.md")).isSymbolicLink()).toBe(true);
  expect(readlinkSync(join(app, "CLAUDE.md"))).toBe("AGENTS.md");
});

test("gives the app a supply-chain block of its own, and denies pnpm's link of each Package's skill", () => {
  const app = target();

  newApp(repository(), { path: app });

  const workspace = read(app, "pnpm-workspace.yaml");
  expect(workspace).toContain("minimumReleaseAge: 10080");
  expect(workspace).toContain('  - "@byarcadia-app/*"');
  expect(workspace).toContain(
    [
      "permissions:",
      '  "@byarcadia-app/agent-skills":',
      "    skills: false",
      '  "@byarcadia-app/scripts":',
      "    skills: false",
      '  "@byarcadia-app/ui":',
      "    skills: false",
      "",
    ].join("\n"),
  );
});

test("holds an auto-installed peer to the app's own React and React Native", () => {
  const root = repository();
  write(
    root,
    "starter/package.json",
    json({ ...starterManifest, dependencies: { react: "19.3.0", "react-native": "0.88.1" } }),
  );
  commit(root, "2026-02-01T00:00:00Z");
  git(root, ["tag", "@byarcadia-app/ui@0.25.0"]);
  const app = target();

  newApp(root, { path: app });

  expect(read(app, "pnpm-workspace.yaml")).toContain(
    ['  "react-dom": "19.3.0"', '  "@react-native/metro-config": "0.88.1"', ""].join("\n"),
  );
});

test("gives the app folder the mode any new folder gets", () => {
  const app = target();
  const other = join(directory(), "other");
  mkdirSync(other);

  newApp(repository(), { path: app });

  expect(statSync(app).mode).toBe(statSync(other).mode);
});

test("ignores the Packages' skills, which the sync links from node_modules", () => {
  const app = target();

  newApp(repository(), { path: app });

  expect(read(app, ".gitignore")).toBe(
    "/.agents/skills/byarcadia-app-*\n/.claude/skills/byarcadia-app-*\n",
  );
});

test("adds no skill line a .gitignore of the Starter holds already", () => {
  const root = repository();
  write(root, "starter/.gitignore", "dist\n/.agents/skills/byarcadia-app-*");
  commit(root, "2026-02-01T00:00:00Z");
  git(root, ["tag", "@byarcadia-app/ui@0.25.0"]);
  const app = target();

  newApp(root, { path: app });

  expect(read(app, ".gitignore")).toBe(
    "dist\n/.agents/skills/byarcadia-app-*\n/.claude/skills/byarcadia-app-*\n",
  );
});

test("starts a local git repository with no remote and no commit", () => {
  const app = target();

  newApp(repository(), { path: app });

  expect(git(app, ["remote"])).toBe("");
  expect(git(app, ["rev-list", "--all", "--count"])).toBe("0\n");
});

test("makes the folders above the app when they are not there", () => {
  const app = join(directory(), "apps", "daylight-arc");

  newApp(repository(), { path: app });

  expect(existsSync(join(app, "app.config.ts"))).toBe(true);
});

test("a release that holds no Starter is named, and writes nothing", () => {
  const root = repository();
  rmSync(join(root, "starter"), { recursive: true });
  commit(root, "2026-02-01T00:00:00Z");
  git(root, ["tag", "@byarcadia-app/ui@0.25.0"]);
  const app = target();

  expect(() => {
    newApp(root, { path: app });
  }).toThrow(
    /^The last release, @byarcadia-app\/ui@0\.25\.0 \([0-9a-f]{7}, 2026-02-01\), holds no starter\/\./,
  );
  expect(existsSync(app)).toBe(false);
});

test("a repository with no release writes nothing", () => {
  const root = repository();
  git(root, ["tag", "--delete", "@byarcadia-app/ui@0.24.0"]);
  const app = target();

  expect(() => {
    newApp(root, { path: app });
  }).toThrow("This clone holds no release tag");
  expect(existsSync(app)).toBe(false);
});

test.each(["Widgets", "my_app", "2d-app", "-app"])(
  "refuses the folder name %j, and writes nothing",
  (name) => {
    const app = target(name);

    expect(() => {
      newApp(repository(), { path: app });
    }).toThrow(`${JSON.stringify(name)} is no app name`);
    expect(existsSync(app)).toBe(false);
  },
);

test.each([
  ['Say "hi"', "is no display name"],
  [" Arc", "is no display name"],
  ["A name that is longer than thirty", "is no display name"],
])("refuses the display name %j, and writes nothing", (name, reason) => {
  const app = target();

  expect(() => {
    newApp(repository(), { path: app, name });
  }).toThrow(reason);
  expect(existsSync(app)).toBe(false);
});

test.each(["arc", "com.byarcadia.", "com.by arcadia.arc", "com.byarcadia.starter"])(
  "refuses the bundle id %j, and writes nothing",
  (bundleId) => {
    const app = target();

    expect(() => {
      newApp(repository(), { path: app, bundleId });
    }).toThrow("is no bundle id");
    expect(existsSync(app)).toBe(false);
  },
);

test("refuses a path that exists, and leaves it as it is", () => {
  const app = target();
  write(app, "notes.md", "mine\n");

  expect(() => {
    newApp(repository(), { path: app });
  }).toThrow(`${app} exists`);
  expect(execFileSync("ls", ["-A", app], { encoding: "utf8" })).toBe("notes.md\n");
});

test("refuses a path inside this repository", () => {
  const root = repository();

  expect(() => {
    newApp(root, { path: "apps/daylight-arc" });
  }).toThrow("is inside this repository");
  expect(existsSync(join(root, "apps"))).toBe(false);
});

test("from a linked worktree, refuses a path inside the main checkout", () => {
  const root = repository();
  const worktree = join(root, ".claude", "worktrees", "change");
  git(root, ["worktree", "add", "--quiet", worktree]);

  expect(() => {
    newApp(worktree, { path: "../daylight-arc" });
  }).toThrow("is inside this repository");
  expect(existsSync(join(root, ".claude", "worktrees", "daylight-arc"))).toBe(false);
});

test("a dependency the release cannot resolve writes nothing", () => {
  const root = repository();
  write(
    root,
    "starter/package.json",
    json({ ...starterManifest, dependencies: { zod: "catalog:" } }),
  );
  commit(root, "2026-02-01T00:00:00Z");
  git(root, ["tag", "@byarcadia-app/ui@0.25.0"]);
  const app = target();

  expect(() => {
    newApp(root, { path: app });
  }).toThrow('starter/package.json: the catalog "default" holds no zod');
  expect(existsSync(app)).toBe(false);
});

test("refuses a workspace dependency on a private unit, which no release publishes", () => {
  const root = repository();
  write(
    root,
    "starter/package.json",
    json({ ...starterManifest, dependencies: { "@byarcadia-app/tool-shared": "workspace:*" } }),
  );
  commit(root, "2026-02-01T00:00:00Z");
  git(root, ["tag", "@byarcadia-app/ui@0.25.0"]);

  expect(() => {
    newApp(root, { path: target() });
  }).toThrow("starter/package.json: no release publishes @byarcadia-app/tool-shared");
});
