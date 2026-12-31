import * as z from "zod/mini";

import type { StorageInstance } from "#src/registry/create-storage.ts";

/** Whose a stored value is: the person's goes with their data, the app's stays as it is. */
export type StoredOwner = "app" | "person";

/** One part of what the app deletes. It may run again after a quit, and then finds less to delete. */
export type DeletionStep = {
  /** What `report` is told when this step fails. */
  name: string;
  run: () => Promise<void> | void;
};

export type DeletionOptions<Name extends PropertyKey> = {
  /** The key of the mark that says a deletion is under way; no entry of the registry has it. */
  markKey: string;
  /** Whose each entry of the registry is: a new entry does not compile until it has its line here. */
  owners: Record<Name, StoredOwner>;
  /** Ends the work that writes data. No write of it may come after this settles. */
  stop?: () => Promise<void> | void;
  /** Lets that work go on after a deletion that failed, also one that failed before `stop`. */
  resume?: () => void;
  /** Run in this order, after `stop` and before the stored values go. */
  steps: readonly DeletionStep[];
  /** Builds the error `run` rejects with, from the name of the step that failed and its throw. */
  report: (step: string, cause: unknown) => Error;
};

export type Deletion = {
  /** Whether the app closed during a deletion, which `run` then finishes. */
  isUnfinished: () => boolean;
  /** Deletes all of the person's data. It rejects at the first step that fails. */
  run: () => Promise<void>;
};

/** How often a deletion the app keeps closing in starts before it is given up. */
const MAX_ATTEMPTS = 3;

const attemptsSchema = z.int();

/** The largest page of memory on a device: the least MMKV maps, and what it never trims below. */
const PAGE_BYTES = 16 * 1024;

/**
 * Overwrites what the removed values left in MMKV's file. A removal only appends to the file, and a
 * trim leaves up to a page, or twice the bytes in use, which the filler then covers.
 */
function overwriteRemoved(instance: StorageInstance, fillerKey: string): void {
  instance.trim();
  instance.set(fillerKey, "0".repeat(Math.max(PAGE_BYTES, 2 * instance.byteSize + 16)));
  removeKey(instance, fillerKey);
  instance.trim();
}

/** MMKV answers `false`, and throws nothing, for a value it could not remove. */
function removeKey(instance: StorageInstance, key: string): void {
  if (!instance.remove(key)) {
    throw new Error(`MMKV did not remove "${key}".`);
  }
}

/** Runs a call that follows a failure: its own throw is rethrown on a later task, not in its place. */
function runAfterFailure(call: () => void): void {
  try {
    call();
  } catch (error) {
    setTimeout(() => {
      throw error;
    });
  }
}

/** The deletion over the app's instance; `entries` are those of its registry. */
export function createDeletion<Name extends PropertyKey>(
  instance: StorageInstance,
  entries: Record<Name, { key: string }>,
  { markKey, owners, stop, resume, steps, report }: DeletionOptions<Name>,
): Deletion {
  const keptKeys = new Set<string>([markKey]);
  for (const name in entries) {
    const { key } = entries[name];
    if (key === markKey) {
      throw new Error(`The deletion's mark needs a key of its own: "${name}" has "${markKey}".`);
    }
    if (owners[name] === "app") {
      keptKeys.add(key);
    }
  }

  /** How often the deletion under way has started; 0 when none is. */
  const readAttempts = (): number => {
    const stored = instance.getString(markKey);
    if (stored === undefined) {
      return 0;
    }
    const parsed = attemptsSchema.safeParse(Number(stored));
    // A mark that does not read as a count still says that a deletion began.
    return parsed.success ? parsed.data : 1;
  };

  const order: readonly DeletionStep[] = [
    {
      name: "attempts",
      run: () => {
        if (readAttempts() >= MAX_ATTEMPTS) {
          throw new Error(`The app closed during each of ${MAX_ATTEMPTS} attempts to delete.`);
        }
      },
    },
    {
      name: "mark",
      run: () => {
        instance.set(markKey, String(readAttempts() + 1));
      },
    },
    { name: "stop", run: () => stop?.() },
    ...steps,
    {
      name: "stored values",
      run: () => {
        for (const key of instance.getAllKeys()) {
          if (!keptKeys.has(key)) {
            removeKey(instance, key);
          }
        }
        overwriteRemoved(instance, `${markKey}/filler`);
        removeKey(instance, markKey);
      },
    },
  ];

  const runInOrder = async (): Promise<void> => {
    for (const step of order) {
      try {
        await step.run();
      } catch (cause) {
        // The mark goes: the next launch must not delete what the person writes from here on.
        runAfterFailure(() => {
          if (instance.getString(markKey) !== undefined) {
            removeKey(instance, markKey);
          }
        });
        runAfterFailure(() => resume?.());

        let failure = new Error(`The deletion failed at "${step.name}".`);
        runAfterFailure(() => {
          failure = report(step.name, cause);
        });

        throw failure;
      }
    }
  };

  let running: Promise<void> | undefined;

  return {
    isUnfinished: () => readAttempts() > 0,
    run: () => {
      running ??= runInOrder().finally(() => {
        running = undefined;
      });

      return running;
    },
  };
}
