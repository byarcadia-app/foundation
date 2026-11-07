import type { ExpoSQLiteDatabase } from "drizzle-orm/expo-sqlite/driver";
import { migrate } from "drizzle-orm/expo-sqlite/migrator";
import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react";

import type { Db } from "#src/db.ts";
import { FOREIGN_KEYS_OFF, FOREIGN_KEYS_ON } from "#src/pragmas.ts";

/** The object drizzle-kit writes to `migrations.js` under `driver: "expo"`. */
export type Migrations = Parameters<typeof migrate>[1];

/** The app's first-launch rows, and the flag in the app's storage that says they were written. */
export type Seed<TSchema extends Record<string, unknown>> = {
  /** Reads the app's flag. */
  isSeeded: () => boolean;
  /** Writes the app's flag, after the run. */
  markSeeded: () => void;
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

/**
 * Checks every foreign key: the keys whose rows name no row, with a count each, or SQLite's throw
 * for a key it cannot follow. Either one is reported, and the app opens.
 */
function checkForeignKeys<TSchema extends Record<string, unknown>>(
  db: Db<TSchema>,
): Error | undefined {
  let rows: unknown[][];
  try {
    rows = db.values("PRAGMA foreign_key_check");
  } catch (cause) {
    return toError(cause);
  }
  if (rows.length === 0) {
    return undefined;
  }
  const counts = new Map<string, number>();
  for (const [table, , parent] of rows) {
    const key = `${String(table)} → ${String(parent)}`;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const keys = [...counts].map(
    ([key, count]) => `${key} (${count} ${count === 1 ? "row" : "rows"})`,
  );

  return new Error(`Rows whose foreign key names no row: ${keys.join(", ")}`);
}

/**
 * Runs the migrations with foreign keys off. Drizzle's migrator wraps them in one transaction, where
 * the `PRAGMA foreign_keys=OFF` drizzle-kit writes before it recreates a table does nothing, and
 * dropping a parent table would delete, orphan or refuse its children's rows.
 */
async function migrateWithForeignKeysOff<TSchema extends Record<string, unknown>>(
  db: Db<TSchema>,
  migrations: Migrations,
): Promise<Error | undefined> {
  db.run(FOREIGN_KEYS_OFF);
  try {
    // SAFETY: `migrate` calls only the dialect and session every synchronous Drizzle SQLite
    // database carries; its type names the Expo driver alone, which the test database is not.
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion
    await migrate(db as ExpoSQLiteDatabase<TSchema>, migrations);

    return checkForeignKeys(db);
  } finally {
    db.run(FOREIGN_KEYS_ON);
  }
}

type MigrationState = {
  success: boolean;
  /** A migration that failed and rolled back: the gate draws the app's error screen. */
  error?: Error | undefined;
};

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
  const [{ success, error }, setMigration] = useState<MigrationState>({ success: false });
  // Read as the gate mounts: from the second launch on, the children render with the migrations.
  const [isSeeded, setIsSeeded] = useState(() => seed?.isSeeded() ?? true);
  // The app's `onError` may be a new function at each render: the migration reports to the latest.
  const latestOnError = useRef(onError);
  // Migrates once per mount, as the app launches: a new `migrations` object at a render adds none.
  const migrated = useRef(false);
  const mounted = useRef(false);

  useLayoutEffect(() => {
    latestOnError.current = onError;
  }, [onError]);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    if (migrated.current) {
      return;
    }
    migrated.current = true;
    // Reports before the state that renders the children or the error screen: a report that waited
    // for an effect would reach the app after its screens had mounted.
    const reportThenRender = (state: MigrationState, report: Error | undefined) => {
      // A gate the app unmounted renders nothing more, and reports nothing either.
      if (!mounted.current) {
        return;
      }
      try {
        if (report !== undefined) {
          latestOnError.current(report, { operation: "migrate" });
        }
      } catch (cause) {
        // Throws in the next render, where the app's error boundary catches it.
        setMigration(() => {
          throw cause;
        });
        return;
      }
      setMigration(state);
    };
    migrateWithForeignKeysOff(db, migrations).then(
      // What the foreign key check found: reported, and the app opens.
      (brokenKeys) => {
        reportThenRender({ success: true }, brokenKeys);
      },
      (cause: unknown) => {
        const failure = toError(cause);
        reportThenRender({ success: false, error: failure }, failure);
      },
    );
  }, [db, migrations]);

  useEffect(() => {
    if (!success || isSeeded || seed === undefined) {
      return;
    }
    try {
      db.transaction((tx) => {
        seed.run(tx);
      });
    } catch (cause) {
      onError(cause, { operation: "seed" });
    } finally {
      // Written after a failure too: the app opens without its defaults rather than retrying a bad
      // row at every launch.
      try {
        seed.markSeeded();
      } catch (cause) {
        onError(cause, { operation: "seed" });
      }
      setIsSeeded(true);
    }
  }, [db, seed, onError, success, isSeeded]);

  if (error !== undefined) {
    return renderError(error);
  }

  if (!success || !isSeeded) {
    return null;
  }

  return children;
}
