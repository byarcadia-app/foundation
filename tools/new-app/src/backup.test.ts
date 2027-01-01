import { existsSync, rmSync } from "node:fs";
import { join } from "node:path";

import { expect, test } from "vite-plus/test";

import {
  appWith,
  commit,
  directory,
  filesWith,
  git,
  read,
  starterRepository,
} from "#test/fixture.ts";

import { newApp } from "./new-app.ts";

// The third-party skills are no part of the option.
const ownFiles = [".", ":(exclude).agents"];

const otherOptions = {
  analytics: true,
  payments: "subscription-rescue",
  widgets: true,
  liveActivity: true,
};
const forms = [{ backup: true }, { ...otherOptions, backup: true }];

test.each([{}, otherOptions])(
  "without the option the app holds no trace of a copy in iCloud, with %j",
  (options) => {
    expect(filesWith(appWith(options), "icloud|cloud-storage|backup", ownFiles)).toEqual([]);
  },
);

test.each(forms)("with %j, the app depends on the Package and the cloud storage SDK", (options) => {
  const app = appWith(options);

  expect(read(app, "package.json")).toMatch(/"@byarcadia-app\/backup": "\d+\.\d+\.\d+"/);
  expect(read(app, "package.json")).toMatch(/"react-native-cloud-storage": "\d+\.\d+\.\d+"/);
  expect(read(app, "pnpm-workspace.yaml")).toContain(
    '  "@byarcadia-app/backup":\n    skills: false\n',
  );
  expect(read(app, ".github/dependabot.yml")).toContain(
    '- dependency-name: "react-native-cloud-storage"\n        update-types: ["version-update:semver-major"]\n',
  );
});

test.each(forms)("with %j, the build gets iCloud, in a container of its variant", (options) => {
  const config = read(appWith(options), "app.config.ts");

  // Without an option, the plugin names the container after the bundle id of the variant.
  expect(config).toMatch(/\n {2}plugins: \[[^]*\n {4}"react-native-cloud-storage",\n/);
});

test.each(forms)("with %j, one folder alone imports the SDK", (options) => {
  const app = appWith(options);

  expect(read(app, "oxlint.config.mts")).toContain(
    '"react-native-cloud-storage": "src/infra/icloud/"',
  );
  expect(filesWith(app, 'from "react-native-cloud-storage"', ["src"])).toEqual([
    "src/infra/icloud/index.ts",
  ]);
});

test.each(forms)("with %j, one backup runs over the app's database, inside its gate", (options) => {
  const app = appWith(options);

  expect(filesWith(app, "createBackup\\(", ["src"])).toEqual(["src/modules/backup/backup.ts"]);
  expect(read(app, "src/app/_layout.tsx")).toMatch(/<DatabaseGate>\s+<BackupSaving \/>/);
  // The gate and a copy that comes back run the same migrations.
  expect(filesWith(app, 'from "./journal"', ["src"])).toEqual([
    "src/db/copy-source.ts",
    "src/db/database-gate.tsx",
  ]);
});

test.each(forms)("with %j, the choice is stored, and each failure has its operation", (options) => {
  const app = appWith(options);

  expect(read(app, "src/infra/storage/index.ts")).toMatch(
    /backup: \{\s+key: "@daylight-arc\/backup",\s+schema: backupStateSchema,\s+default: DEFAULT_BACKUP_STATE,/,
  );
  expect(read(app, "src/infra/error-reporting/operation.ts")).toContain(
    "| `backup.${BackupOperation}`",
  );
});

test.each(forms)("with %j, the app's catalogue and Task Router lead to its doc", (options) => {
  const app = appWith(options);

  expect(read(app, ".ai/primitives.json")).toContain('"docs": ["docs/agents/backup.md"]');
  expect(read(app, "AGENTS.md")).toContain("`docs/agents/backup.md`");
  expect(read(app, "docs/agents/database.md")).toContain("`src/db/journal.ts`");
});

test("a release that holds no backup option is named, and writes nothing", () => {
  const root = starterRepository();
  rmSync(join(root, "tools/new-app/template/backup"), { recursive: true });
  commit(root, "2026-02-01T00:00:00Z");
  git(root, ["tag", "@byarcadia-app/ui@0.25.0"]);
  const app = join(directory(), "daylight-arc");

  expect(() => {
    newApp(root, { path: app, backup: true });
  }).toThrow("holds no backup option. Nothing is written: --backup works once");
  expect(existsSync(app)).toBe(false);
});
