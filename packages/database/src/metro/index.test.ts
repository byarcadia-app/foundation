import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vite-plus/test";

import { migrationsFolder } from "#test/fixture/index.ts";

import { withMigrations } from "./index.ts";
import { migrationsCacheVersion } from "./migrations-cache-version.ts";

let root: string;

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "database-metro-"));
  mkdirSync(join(root, "src", "db", "migrations"), { recursive: true });
  writeFileSync(join(root, "src", "db", "migrations", "0000_first.sql"), "CREATE TABLE a (id);");
  writeFileSync(join(root, "src", "db", "migrations", "0001_second.sql"), "CREATE TABLE b (id);");
});

afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

describe("migrationsCacheVersion", () => {
  it("is the same for the same migrations", () => {
    expect(migrationsCacheVersion(migrationsFolder)).toBe(migrationsCacheVersion(migrationsFolder));
    expect(migrationsCacheVersion(migrationsFolder)).toMatch(/^migrations-[0-9a-f]{40}$/);
  });

  it("changes when a migration's text changes", () => {
    const folder = join(root, "src", "db", "migrations");
    const before = migrationsCacheVersion(folder);

    writeFileSync(join(folder, "0001_second.sql"), "CREATE TABLE b (id, name);");

    expect(migrationsCacheVersion(folder)).not.toBe(before);
  });

  it("changes when a migration is added or renamed", () => {
    const folder = join(root, "src", "db", "migrations");
    const before = migrationsCacheVersion(folder);

    writeFileSync(join(folder, "0002_third.sql"), "CREATE TABLE c (id);");
    const added = migrationsCacheVersion(folder);

    expect(added).not.toBe(before);

    rmSync(join(folder, "0002_third.sql"));
    writeFileSync(join(folder, "0002_renamed.sql"), "CREATE TABLE c (id);");

    expect(migrationsCacheVersion(folder)).not.toBe(added);
  });

  it("ignores files that are not `.sql`, such as drizzle-kit's `meta/` and `migrations.js`", () => {
    const folder = join(root, "src", "db", "migrations");
    const before = migrationsCacheVersion(folder);

    mkdirSync(join(folder, "meta"));
    writeFileSync(join(folder, "meta", "_journal.json"), "{}");
    writeFileSync(join(folder, "migrations.js"), "export default {};");

    expect(migrationsCacheVersion(folder)).toBe(before);
  });
});

describe("withMigrations", () => {
  it("adds `sql` to the source extensions", () => {
    const config = withMigrations(
      { projectRoot: root, resolver: { sourceExts: ["ts", "tsx"] } },
      { migrations: "src/db/migrations" },
    );

    expect(config.resolver.sourceExts).toEqual(["ts", "tsx", "sql"]);
  });

  it("adds `sql` once when the config already reads it", () => {
    const config = withMigrations(
      { projectRoot: root, resolver: { sourceExts: ["ts", "sql"] } },
      { migrations: "src/db/migrations" },
    );

    expect(config.resolver.sourceExts).toEqual(["ts", "sql"]);
  });

  it("appends the hash of the migrations to the cache version", () => {
    const folder = join(root, "src", "db", "migrations");
    const config = withMigrations(
      { projectRoot: root, cacheVersion: "1.0" },
      { migrations: "src/db/migrations" },
    );

    expect(config.cacheVersion).toBe(`1.0:${migrationsCacheVersion(folder)}`);
  });

  it("sets the cache version to the hash when the config has none", () => {
    const config = withMigrations({ projectRoot: root }, { migrations: "src/db/migrations" });

    expect(config.cacheVersion).toBe(migrationsCacheVersion(join(root, "src", "db", "migrations")));
    expect(config.resolver.sourceExts).toEqual(["sql"]);
  });

  it("takes an absolute folder", () => {
    const folder = join(root, "src", "db", "migrations");
    const config = withMigrations({ cacheVersion: "1.0" }, { migrations: folder });

    expect(config.cacheVersion).toBe(`1.0:${migrationsCacheVersion(folder)}`);
  });

  it("leaves the input config and its extensions as they were", () => {
    const sourceExts = ["ts"];
    const input = { projectRoot: root, cacheVersion: "1.0", resolver: { sourceExts } };

    withMigrations(input, { migrations: "src/db/migrations" });

    expect(input).toEqual({
      projectRoot: root,
      cacheVersion: "1.0",
      resolver: { sourceExts: ["ts"] },
    });
  });

  it("keeps every other setting, so a wrapper outside it still sees them", () => {
    // A variable, not a literal: Metro's own config has settings `MetroConfigLike` does not name.
    const input = {
      projectRoot: root,
      watchFolders: ["/a"],
      resolver: { sourceExts: ["ts"], assetExts: ["png"] },
    };
    const config = withMigrations(input, { migrations: "src/db/migrations" });

    expect(config.watchFolders).toEqual(["/a"]);
    expect(config.resolver.assetExts).toEqual(["png"]);
  });

  it("throws when the folder does not exist", () => {
    expect(() => withMigrations({ projectRoot: root }, { migrations: "nope" })).toThrow(/ENOENT/);
  });
});
