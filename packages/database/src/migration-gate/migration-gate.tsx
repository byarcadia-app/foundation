import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react";

import type { Db } from "#src/database/db.ts";
import { openFailureOf } from "#src/database/failed-open.ts";
import { toError } from "#src/database/to-error.ts";

import {
  migrateWithForeignKeysOff,
  reportOfCheck,
  type ForeignKeyCheck,
  type Migrations,
} from "./run-migrations.ts";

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
   * the migrations: the app reports it, and hides its splash screen on `"open"` and `"migrate"`.
   */
  onError: (cause: unknown, context: { operation: "open" | "migrate" | "seed" }) => void;
  /** The app's own screen for a file that did not open or a failed migration. */
  renderError: (error: Error) => ReactNode;
  /** Runs once, after the migrations, while its flag reads false. */
  seed?: Seed<TSchema>;
  children: ReactNode;
};

type MigrationState =
  | { status: "running" }
  /** The file did not open, or a migration rolled back: the gate draws the app's error screen. */
  | { status: "failed"; operation: "open" | "migrate"; error: Error }
  /** The migrations ran; what the foreign key check found is reported, and the app opens. */
  | { status: "migrated"; check: ForeignKeyCheck };

/** What the app's `onError` hears about the open and the migrations, if anything. */
function reportOf(state: MigrationState): Error | undefined {
  if (state.status === "failed") {
    return state.error;
  }

  return state.status === "running" ? undefined : reportOfCheck(state.check);
}

/** The app's `onError`, the same for every schema. */
type OnError = MigrationGateProps<never>["onError"];

/** Hands the app's `onError` what the open or the migrations left to report, if anything. */
function report(state: MigrationState, onError: OnError): void {
  const error = reportOf(state);
  if (error !== undefined) {
    onError(error, { operation: state.status === "failed" ? state.operation : "migrate" });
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
 * they run, and the children once they are done. Over a file that did not open it runs nothing and
 * renders the app's error screen. It renders no UI of its own.
 */
export function MigrationGate<TSchema extends Record<string, unknown>>({
  db,
  migrations,
  onError,
  renderError,
  seed,
  children,
}: MigrationGateProps<TSchema>): ReactNode {
  const [migration, setMigration] = useState<MigrationState>(() => {
    const error = openFailureOf(db);

    return error === undefined
      ? { status: "running" }
      : { status: "failed", operation: "open", error };
  });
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
    if (migrated.current || openFailureOf(db) !== undefined) {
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
        setMigration({ status: "failed", operation: "migrate", error: toError(cause) });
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
