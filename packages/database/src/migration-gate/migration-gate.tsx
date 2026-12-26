import type { ExpoSQLiteDatabase } from "drizzle-orm/expo-sqlite/driver";
import { migrate } from "drizzle-orm/expo-sqlite/migrator";
import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react";

import type { Db } from "#src/database/db.ts";
import { FOREIGN_KEYS_OFF, FOREIGN_KEYS_ON } from "#src/database/pragmas.ts";

/** The object drizzle-kit writes to `migrations.js` under `driver: "expo"`. */
export type Migrations = Parameters<typeof migrate>[1];

/** Where the app keeps the flag that says the first-launch rows were written. */
export type SeedStorage = {
  read: () => boolean;
  write: (isSeeded: boolean) => void;
};

/** The app's first-launch rows, and the flag in the app's storage that says they were written. */
export type Seed<TSchema extends Record<string, unknown>> = {
  /** The app's flag: read before the run, written `true` after it. */
  storage: SeedStorage;
  /**
   * Writes the default rows inside the gate's transaction. It returns `undefined`, not `void`, so
   * an async run, whose writes would land after the commit, fails the type check.
   */
  run: (db: Db<TSchema>) => undefined;
};

export type MigrationGateProps<TSchema extends Record<string, unknown>> = {
  /** The app's database, from `createDatabase`. */
  db: Db<TSchema>;
  /** The default export of the app's `migrations.js`. */
  migrations: Migrations;
  /**
   * Called once for each throw of a failed step, and for a foreign key the check finds broken after
   * the migrations: the app reports it, and hides its splash screen when a migration fails.
   */
  onError: (cause: unknown, context: { operation: "migrate" | "seed" }) => void;
  /** The app's own screen for a failed migration. */
  renderError: (error: Error) => ReactNode;
  /** Runs once, after the migrations, while its flag reads false. */
  seed?: Seed<TSchema>;
  children: ReactNode;
};

function toError(cause: unknown): Error {
  return cause instanceof Error ? cause : new Error(String(cause));
}

/** What the foreign key check found: the keys whose rows name no row, or SQLite's throw. */
type ForeignKeyCheck = { brokenKeys: string[] } | { failure: Error };

/**
 * Checks every foreign key: the keys whose rows name no row, with a count each, or SQLite's throw
 * for a key it cannot follow. Either one is reported, and the app opens.
 */
function checkForeignKeys<TSchema extends Record<string, unknown>>(
  db: Db<TSchema>,
): ForeignKeyCheck {
  let rows: unknown[][];
  try {
    rows = db.values("PRAGMA foreign_key_check");
  } catch (cause) {
    return { failure: toError(cause) };
  }
  const counts = new Map<string, number>();
  for (const [table, , parent] of rows) {
    const key = `${String(table)} → ${String(parent)}`;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  return {
    brokenKeys: [...counts].map(
      ([key, count]) => `${key} (${count} ${count === 1 ? "row" : "rows"})`,
    ),
  };
}

/** Drizzle's table of applied migrations: its migrator creates it and adds one row for each. */
const MIGRATIONS_TABLE = "__drizzle_migrations";

/** How many migrations the database has applied; none before Drizzle creates its table. */
function countAppliedMigrations<TSchema extends Record<string, unknown>>(db: Db<TSchema>): number {
  const tables = db.values(
    `SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = '${MIGRATIONS_TABLE}'`,
  );
  if (tables.length === 0) {
    return 0;
  }
  const [row] = db.values(`SELECT count(*) FROM "${MIGRATIONS_TABLE}"`);

  return Number(row?.[0] ?? 0);
}

/**
 * Runs the migrations with foreign keys off. Drizzle's migrator wraps them in one transaction, where
 * the `PRAGMA foreign_keys=OFF` drizzle-kit writes before it recreates a table does nothing, and
 * dropping a parent table would delete, orphan or refuse its children's rows.
 */
async function migrateWithForeignKeysOff<TSchema extends Record<string, unknown>>(
  db: Db<TSchema>,
  migrations: Migrations,
): Promise<ForeignKeyCheck> {
  db.run(FOREIGN_KEYS_OFF);
  try {
    const appliedBefore = countAppliedMigrations(db);
    // SAFETY: `migrate` calls only the dialect and session every synchronous Drizzle SQLite
    // database carries; its type names the Expo driver alone, which the test database is not.
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion, typescript/no-unsafe-class-instance-assignment
    await migrate(db as ExpoSQLiteDatabase<TSchema>, migrations);

    // A violation is reported on the launch that caused it, never again by a launch with nothing new.
    return countAppliedMigrations(db) > appliedBefore ? checkForeignKeys(db) : { brokenKeys: [] };
  } finally {
    db.run(FOREIGN_KEYS_ON);
  }
}

type MigrationState =
  | { status: "running" }
  /** A migration that failed and rolled back: the gate draws the app's error screen. */
  | { status: "failed"; error: Error }
  /** The migrations ran; what the foreign key check found is reported, and the app opens. */
  | { status: "migrated"; check: ForeignKeyCheck };

/** What the app's `onError` hears about the migrations, if anything. */
function reportOf(state: MigrationState): Error | undefined {
  if (state.status === "failed") {
    return state.error;
  }
  if (state.status === "running") {
    return undefined;
  }
  if ("failure" in state.check) {
    return state.check.failure;
  }
  const { brokenKeys } = state.check;

  return brokenKeys.length === 0
    ? undefined
    : new Error(`Rows whose foreign key names no row: ${brokenKeys.join(", ")}`);
}

/** The app's `onError`, the same for every schema. */
type OnError = MigrationGateProps<never>["onError"];

/** Hands the app's `onError` what the migrations left to report, if anything. */
function report(state: MigrationState, onError: OnError): void {
  const error = reportOf(state);
  if (error !== undefined) {
    onError(error, { operation: "migrate" });
  }
}

/**
 * Writes the default rows in one transaction, then the flag. The flag is written after a failure
 * too: the app opens without its defaults rather than retrying a bad row at every launch.
 */
function runSeed<TSchema extends Record<string, unknown>>(
  db: Db<TSchema>,
  seed: Seed<TSchema>,
  onError: OnError,
): void {
  try {
    db.transaction((tx) => {
      seed.run(tx);
    });
  } catch (cause) {
    onError(cause, { operation: "seed" });
  } finally {
    try {
      seed.storage.write(true);
    } catch (cause) {
      onError(cause, { operation: "seed" });
    }
  }
}

/**
 * Holds the app's tree back until its migrations, and its seed, have run: it renders nothing while
 * they run, and the children once they are done. It renders no UI of its own.
 */
export function MigrationGate<TSchema extends Record<string, unknown>>({
  db,
  migrations,
  onError,
  renderError,
  seed,
  children,
}: MigrationGateProps<TSchema>): ReactNode {
  const [migration, setMigration] = useState<MigrationState>({ status: "running" });
  // Read as the gate mounts: from the second launch on, the children render with the migrations.
  const [isSeeded] = useState(() => seed?.storage.read() ?? true);
  // The app's `onError` may be a new function at each render; a state is reported once.
  const reported = useRef<MigrationState>(undefined);
  // Migrates once per mount, as the app launches: a new `migrations` object at a render adds none.
  const migrated = useRef(false);
  // The seed runs as the migrations settle, with the props of the last render before they do.
  const latest = useRef({ seed, onError });
  useLayoutEffect(() => {
    latest.current = { seed, onError };
  });
  // A gate unmounted before its migrations settle neither seeds nor reports: the next mount does.
  const isMounted = useRef(false);
  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  useEffect(() => {
    if (migrated.current) {
      return;
    }
    migrated.current = true;
    migrateWithForeignKeysOff(db, migrations).then(
      (check) => {
        if (!isMounted.current) {
          return;
        }
        const state: MigrationState = { status: "migrated", check };
        const pending = isSeeded ? undefined : latest.current.seed;
        if (pending !== undefined) {
          // The gate renders nothing until the seed is done: the migrations are reported first.
          reported.current = state;
          const thrown: unknown[] = [];
          for (const step of [
            () => report(state, latest.current.onError),
            () => runSeed(db, pending, latest.current.onError),
          ]) {
            try {
              step();
            } catch (error) {
              thrown.push(error);
            }
          }
          // An `onError` that throws reaches the app's error boundary, as a throw in an effect does,
          // and the seed runs all the same.
          if (thrown.length > 0) {
            setMigration(() => {
              throw thrown[0];
            });
            return;
          }
        }
        setMigration(state);
      },
      (cause: unknown) => {
        setMigration({ status: "failed", error: toError(cause) });
      },
    );
  }, [db, migrations, isSeeded]);

  // A layout effect runs in the commit that mounts the error screen or the children, before any
  // `useEffect` of theirs: the report goes out before the app's screens act on their mount.
  useLayoutEffect(() => {
    if (reported.current === migration) {
      return;
    }
    reported.current = migration;
    report(migration, onError);
  }, [migration, onError]);

  if (migration.status === "failed") {
    return renderError(migration.error);
  }

  if (migration.status === "running") {
    return null;
  }

  return children;
}
