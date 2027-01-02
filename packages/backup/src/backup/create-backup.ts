import { type BackupFile, backupPath, parseBackups } from "#src/backup-file/backup-file.ts";
import { copyWithout } from "#src/copy/copy-without.ts";
import {
  countChanges,
  didOpen,
  isDatabaseFile,
  isIntact,
  schemaVersionOf,
  withoutWal,
} from "#src/copy/database-file.ts";
import { hasNoRow } from "#src/copy/has-no-row.ts";
import { newReplacementId, replaceRows, replacementIdOf } from "#src/copy/replace-rows.ts";
import { CopiesNotListedError } from "#src/errors/copies-not-listed.ts";
import { createReport } from "#src/errors/report-error.ts";
import type { BackupState } from "#src/state/state.ts";

import type { Backup } from "./backup.ts";
import type { BackupConnection, BackupOptions } from "./options.ts";
import type { DeleteResult, RestoreResult, SaveResult, UndoResult } from "./results.ts";

/** The copies one install keeps: the last, and the one before it in case the last is damaged. */
const KEPT_COPIES = 2;
/** The local file that holds the data from before a restore. */
const UNDO_DATABASE = "backup-before-restore.db";

/** What keeps a restore from replacing the rows, or `null`. */
type Stop = "busy" | "changed" | null;

/** Keeps copies of the app's database in the person's own cloud folder, and restores one. */
export function createBackup<Database extends BackupConnection>({
  connection,
  sqlite,
  cloud,
  migrations,
  emptyTables = [],
  leaveOut,
  prepare = async () => {},
  isBusy = () => false,
  isEmpty,
  newestAt = () => null,
  storage,
  appState,
  onRestored,
  onError,
}: BackupOptions<Database>): Backup {
  const report = createReport(onError);
  const latestSchema = Math.max(0, ...migrations.journal.entries.map(({ when }) => when));
  // Asked once: a file that fails later rejects what the app awaits, and is no `busy`.
  const isOpen = didOpen(connection);
  let savedChanges = isOpen ? countChanges(connection) : 0;
  let queue: Promise<unknown> = Promise.resolve();
  /** Counts the calls of `forgetData`: a restore that began before one brings nothing back. */
  let forgotten = 0;
  /** What an undo returns the switch to. Nothing is undone after another launch. */
  let isEnabledBefore: boolean | null = null;
  /** The `changeCount` the last restore left. */
  let restoredChanges = 0;
  /** SQLite does not count a replacement as a change. */
  let replacements = 0;
  /** The undos asked for and not done: a restore ahead of one would replace the rows it returns. */
  let undosWaiting = 0;
  /** The cloud may list a copy for a while after it was deleted, and refuses to delete it again. */
  const deletedPaths = new Set<string>();

  /** One operation at a time: a save never reads a database a restore is writing. */
  function enqueue<Result>(operation: () => Promise<Result>): Promise<Result> {
    const result = queue.then(operation);
    queue = result.catch(() => undefined);
    return result;
  }

  /** Whether nothing may read the rows or replace them now. */
  const isBlocked = () => !isOpen || isBusy();

  function update(change: Partial<BackupState>): void {
    storage.write({ ...storage.read(), ...change });
  }

  function readInstallId(): string {
    const { installId } = storage.read();
    if (installId !== null) {
      return installId;
    }
    const created = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
    update({ installId: created });
    return created;
  }

  async function listCopies(): Promise<BackupFile[]> {
    return parseBackups(await cloud.readdir("/")).filter(({ path }) => !deletedPaths.has(path));
  }

  async function deleteCopy(path: string): Promise<void> {
    await cloud.unlink(path);
    deletedPaths.add(path);
  }

  /** Deletes those that are still there. One that fails leaves the others to go. */
  async function deleteEach(paths: readonly string[]): Promise<void> {
    const deletions = paths.filter((path) => !deletedPaths.has(path)).map(deleteCopy);
    await Promise.allSettled(deletions);
    await Promise.all(deletions);
  }

  async function prune(installId: string): Promise<void> {
    try {
      const own = (await listCopies()).filter((backup) => backup.installId === installId);
      for (const { path } of own.slice(KEPT_COPIES)) {
        await deleteCopy(path);
      }
    } catch (cause) {
      report(cause, "prune");
    }
  }

  async function readBytes(): Promise<Uint8Array> {
    if (emptyTables.length === 0 && leaveOut === undefined) {
      return connection.serializeAsync();
    }
    // expo-sqlite shares one connection per name, and a copy left half made must not be found again.
    const copy = await sqlite.openDatabaseAsync(":memory:", { useNewConnection: true });
    try {
      await copyWithout(copy, connection.databasePath, { emptyTables, leaveOut });
      return await copy.serializeAsync();
    } finally {
      await copy.closeAsync();
    }
  }

  async function saveNow(): Promise<SaveResult> {
    if (storage.read().isEnabled !== true) {
      return { kind: "off" };
    }
    update({ isPending: true });
    if (isBlocked()) {
      return { kind: "busy" };
    }
    if (isEmpty === undefined ? await hasNoRow(connection, emptyTables) : isEmpty()) {
      return { kind: "empty" };
    }
    if (!(await cloud.isCloudAvailable())) {
      return { kind: "unavailable" };
    }
    const installId = readInstallId();
    const createdAt = Date.now();
    const changes = countChanges(connection);
    const backup = { createdAt, installId, schemaVersion: schemaVersionOf(connection) ?? 0 };
    const path = backupPath(backup);
    const bytes = await readBytes();
    if (storage.read().isEnabled !== true) {
      return { kind: "off" };
    }
    // What began meanwhile may be in the bytes, unfinished.
    if (isBlocked()) {
      return { kind: "busy" };
    }
    await cloud.writeFile(path, bytes, { mimeType: "application/vnd.sqlite3" });
    savedChanges = changes;
    update({ savedAt: createdAt, isPending: countChanges(connection) !== changes });
    await prune(installId);
    return { kind: "saved", backup: { ...backup, path } };
  }

  function hasUnsavedRows(): boolean {
    const { isPending, savedAt } = storage.read();
    return isPending || savedAt === null || countChanges(connection) !== savedChanges;
  }

  async function savePending(): Promise<void> {
    try {
      await enqueue(async () => {
        if (storage.read().isPending) {
          await saveNow();
        }
      });
    } catch (cause) {
      report(cause, "save");
    }
  }

  /** A crash comes with no way to the background, so nothing noted the last rows. */
  function notePending(): void {
    try {
      const { savedAt } = storage.read();
      if (savedAt !== null && (newestAt() ?? 0) > savedAt) {
        update({ isPending: true });
      }
    } catch (cause) {
      report(cause, "save");
    }
  }

  /** Kept at once, and with the switch off too: iOS may close the app before the copy is made, or
   * before what makes it busy has written its last row. */
  function noteLeaving(): void {
    try {
      if (isBusy() || hasUnsavedRows()) {
        update({ isPending: true });
      }
    } catch (cause) {
      report(cause, "save");
    }
  }

  /** Runs once the result is settled: a throw of the app's own changes nothing here. */
  function announceRestored(from: "copy" | "undo"): void {
    try {
      onRestored(from);
    } catch (cause) {
      report(cause, "restored");
    }
  }

  async function openCopy(bytes: Uint8Array): Promise<Database | null> {
    if (!isDatabaseFile(bytes)) {
      return null;
    }
    try {
      return await sqlite.deserializeDatabaseAsync(withoutWal(bytes));
    } catch {
      return null;
    }
  }

  /** What stops a copy from being restored, or `null`: a damaged file throws at a read. */
  function refusalOf(source: Database): "newer" | "unreadable" | null {
    try {
      const version = schemaVersionOf(source);
      if (version === null || !isIntact(source)) {
        return "unreadable";
      }
      return version > latestSchema ? "newer" : null;
    } catch {
      return "unreadable";
    }
  }

  async function isUsable(source: Database): Promise<boolean> {
    try {
      await prepare(source);
      return true;
    } catch (cause) {
      report(cause, "prepare");
      return false;
    }
  }

  /** What the database was open for is done, so a failure to close it changes no result. */
  async function close(database: Database): Promise<void> {
    try {
      await database.closeAsync();
    } catch (cause) {
      report(cause, "finish");
    }
  }

  /** Moves with every row written, and with every replacement: a yes to lose the rows counts once. */
  const changeCount = () => (isOpen ? countChanges(connection) : 0) + replacements;

  function finishRestore(): void {
    // A person who turned the backup off keeps it off.
    const isEnabled = storage.read().isEnabled ?? true;
    update({ isEnabled, isPending: true });
    announceRestored("copy");
    // Cleared after the call: a launch repeats a call the app closed in, but not one that threw.
    update({ restoreId: null });
  }

  function finishUndo(isEnabled: boolean | null): void {
    update({ isEnabled, isPending: true });
    announceRestored("undo");
    // Cleared after the call, as in `finishRestore`.
    update({ unfinishedUndo: null });
  }

  /** An undo returns to the person's last choice, also one a launch has yet to finish. */
  function chooseSwitch(isEnabled: boolean, change: Partial<BackupState> = {}): void {
    const { unfinishedUndo: undo } = storage.read();
    isEnabledBefore = isEnabled;
    update({ ...change, isEnabled, unfinishedUndo: undo && { ...undo, isEnabled } });
  }

  /** Puts the copy in the place of the rows, which the undo keeps, unless something stops it. */
  async function replaceWith(source: Database, whatStops: () => Stop): Promise<RestoreResult> {
    let kind: RestoreResult["kind"] = "busy";
    const { canUndoRestore: hadUndo } = storage.read();
    let isUndoReplaced = false;
    // Before the file is there: a launch that finds this set deletes it.
    update({ canUndoRestore: true });
    try {
      const undo = await sqlite.openDatabaseAsync(UNDO_DATABASE);
      try {
        // All in one go, with no `await`: what the app wrote in between would be lost.
        const stop = whatStops();
        if (stop === null) {
          replaceRows(sqlite, { from: connection, to: undo, id: newReplacementId() });
          isUndoReplaced = true;
          const id = newReplacementId();
          update({ restoreId: id });
          replaceRows(sqlite, { from: source, to: connection, id });
          replacements += 1;
          kind = "restored";
          isEnabledBefore = storage.read().isEnabled;
          finishRestore();
          restoredChanges = changeCount();
        } else {
          kind = stop;
        }
      } finally {
        await close(undo);
      }
    } finally {
      if (kind !== "restored") {
        update({ restoreId: null });
        // The rows an earlier restore replaced stay, for its undo.
        if (isUndoReplaced || !hadUndo) {
          await forgetUndo();
        }
      }
    }
    return { kind };
  }

  async function restoreNow(backup: BackupFile, whatStops: () => Stop): Promise<RestoreResult> {
    if (isBlocked()) {
      return { kind: "busy" };
    }
    if (backup.schemaVersion > latestSchema) {
      return { kind: "newer" };
    }
    const source = await openCopy(await cloud.readFile(backup.path, { format: "bytes" }));
    if (source === null) {
      return { kind: "unreadable" };
    }
    try {
      const refusal = refusalOf(source);
      if (refusal !== null) {
        return { kind: refusal };
      }
      return (await isUsable(source))
        ? await replaceWith(source, whatStops)
        : { kind: "unreadable" };
    } finally {
      await close(source);
    }
  }

  async function undoNow(
    isEnded: () => boolean,
    agreedChanges: number | undefined,
  ): Promise<UndoResult> {
    // Opening a file that is not there creates an empty one, which would wipe the app.
    if (!storage.read().canUndoRestore) {
      return { kind: "none" };
    }
    const undo = await sqlite.openDatabaseAsync(UNDO_DATABASE);
    try {
      if (isEnded()) {
        return { kind: "none" };
      }
      if (isBlocked()) {
        return { kind: "busy" };
      }
      if (changeCount() !== (agreedChanges ?? restoredChanges)) {
        return { kind: "changed" };
      }
      const id = newReplacementId();
      // Kept before the rows are back: a launch that finds them returns the switch with them.
      update({ unfinishedUndo: { id, isEnabled: isEnabledBefore } });
      replaceRows(sqlite, { from: undo, to: connection, id });
      replacements += 1;
      finishUndo(isEnabledBefore);
    } finally {
      await close(undo);
    }
    await forgetUndo();
    return { kind: "restored" };
  }

  async function deleteUndo(): Promise<void> {
    if (!storage.read().canUndoRestore) {
      return;
    }
    // Opening creates a missing file, which expo-sqlite would refuse to delete.
    const undo = await sqlite.openDatabaseAsync(UNDO_DATABASE);
    await undo.closeAsync();
    await sqlite.deleteDatabaseAsync(UNDO_DATABASE);
    update({ canUndoRestore: false });
  }

  async function forgetUndo(): Promise<void> {
    try {
      await deleteUndo();
    } catch (cause) {
      report(cause, "forgetUndo");
    }
  }

  /** The app may have closed in a restore or an undo: its id tells whether the rows were replaced. */
  async function settleReplacement(): Promise<void> {
    try {
      const { restoreId, unfinishedUndo } = storage.read();
      if (restoreId !== null && replacementIdOf(connection) === restoreId) {
        finishRestore();
      } else if (unfinishedUndo !== null && replacementIdOf(connection) === unfinishedUndo.id) {
        finishUndo(unfinishedUndo.isEnabled);
      } else if (restoreId !== null || unfinishedUndo !== null) {
        update({ restoreId: null, unfinishedUndo: null });
      }
    } catch (cause) {
      report(cause, "finish");
    }
    await forgetUndo();
  }

  async function deleteNow(): Promise<DeleteResult> {
    chooseSwitch(false, { isPending: false });
    let listed: BackupFile[];
    try {
      if (!(await cloud.isCloudAvailable())) {
        return { kind: "unavailable" };
      }
      listed = await listCopies();
    } catch (cause) {
      throw new CopiesNotListedError(cause);
    }
    await deleteEach(listed.map(({ path }) => path));
    update({ savedAt: null });
    return { kind: "deleted" };
  }

  /** Whether `forgetData` ran since this was called. */
  function watchForgotten(): () => boolean {
    const before = forgotten;
    return () => forgotten !== before;
  }

  return {
    start: () => {
      // Nothing is settled or deleted: what a restore kept may be the only rows left.
      if (!isOpen) {
        return () => {};
      }
      void enqueue(settleReplacement);
      notePending();
      void savePending();
      const subscription = appState.addEventListener("change", (status) => {
        if (status === "background") {
          noteLeaving();
          void savePending();
        }
      });
      return () => {
        subscription.remove();
      };
    },
    save: () => enqueue(saveNow),
    find: async () =>
      (await cloud.isCloudAvailable())
        ? { kind: "found", backups: await listCopies() }
        : { kind: "unavailable" },
    changeCount,
    restore: (backup, agreedChanges) => {
      const isEnded = watchForgotten();
      const whatStops = () => {
        if (isBlocked() || isEnded() || undosWaiting > 0) {
          return "busy";
        }
        return changeCount() === agreedChanges ? null : "changed";
      };
      return enqueue(() => restoreNow(backup, whatStops));
    },
    undoRestore: (agreedChanges) => {
      const isEnded = watchForgotten();
      undosWaiting += 1;
      return enqueue(() => undoNow(isEnded, agreedChanges)).finally(() => {
        undosWaiting -= 1;
      });
    },
    setEnabled: (isEnabled) => {
      chooseSwitch(isEnabled);
    },
    deleteAll: () => enqueue(deleteNow),
    deleteCopies: deleteEach,
    forgetData: () => {
      forgotten += 1;
      chooseSwitch(false, { isPending: false });
      // With nothing to delete it does not wait for what the cloud is still busy with.
      return storage.read().canUndoRestore ? enqueue(deleteUndo) : Promise.resolve();
    },
  };
}
