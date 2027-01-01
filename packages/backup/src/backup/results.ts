import type { BackupFile } from "#src/backup-file/backup-file.ts";

/**
 * `saved` means handed to the cloud, which uploads on its own: never that the upload is done.
 * `busy`: `isBusy` answered `true`, or the app's database file did not open.
 */
export type SaveResult =
  | { kind: "saved"; backup: BackupFile }
  | { kind: "off" | "unavailable" | "busy" | "empty" };

/** The copies, newest first. */
export type FoundBackups = { kind: "found"; backups: BackupFile[] } | { kind: "unavailable" };

export type RestoreResult = {
  /**
   * `newer`: a later version of the app wrote it. `busy`: the app began or deleted something
   * meanwhile, an undo waits, or the app's database file did not open. `changed`: the data is no
   * longer what the person agreed to lose, so ask again. In each case but `restored` the data stays.
   */
  kind: "restored" | "newer" | "unreadable" | "busy" | "changed";
};

export type UndoResult = {
  /**
   * `none`: there is nothing to put back. `busy`: `isBusy` answered `true`, or the app's database
   * file did not open. `changed`: rows were written since the restore, or since the person agreed
   * to lose them, so ask first.
   */
  kind: "restored" | "none" | "busy" | "changed";
};

export type DeleteResult = { kind: "deleted" | "unavailable" };
