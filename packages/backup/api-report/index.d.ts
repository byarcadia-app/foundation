import { a as BackupRow, c as DEFAULT_BACKUP_STATE, i as BackupOptions, l as backupStateSchema, n as BackupConnection, o as BackupSQLiteModule, r as BackupOperation, s as BackupState, t as BackupCloud } from "./options.js";
/** One copy in the cloud, read from its name alone: nothing is downloaded to list it. */
type BackupFile = {
  path: string;
  /** Epoch milliseconds. */
  createdAt: number;
  installId: string;
  /** The `when` of the last migration the copy holds. */
  schemaVersion: number;
};
/**
 * `saved` means handed to the cloud, which uploads on its own: never that the upload is done.
 * `busy`: `isBusy` answered `true`, or the app's database file did not open.
 */
type SaveResult = {
  kind: "saved";
  backup: BackupFile;
} | {
  kind: "off" | "unavailable" | "busy" | "empty";
};
/** The copies, newest first. */
type FoundBackups = {
  kind: "found";
  backups: BackupFile[];
} | {
  kind: "unavailable";
};
type RestoreResult = {
  /**
   * `newer`: a later version of the app wrote it. `busy`: the app began or deleted something
   * meanwhile, an undo waits, or the app's database file did not open. `changed`: the data is no
   * longer what the person agreed to lose, so ask again. In each case but `restored` the data stays.
   */
  kind: "restored" | "newer" | "unreadable" | "busy" | "changed";
};
type UndoResult = {
  /**
   * `none`: there is nothing to put back. `busy`: `isBusy` answered `true`, or the app's database
   * file did not open. `changed`: rows were written since the restore, or since the person agreed
   * to lose them, so ask first.
   */
  kind: "restored" | "none" | "busy" | "changed";
};
type DeleteResult = {
  kind: "deleted" | "unavailable";
};
/** The app's one backup. Over a database file that did not open it saves and restores nothing. */
type Backup = {
  /** Saves a copy when the app goes to the background, if a row changed. At once it finishes a restore
   * the app closed in, and ends the undo of an earlier launch. Returns the stop. */
  start: () => () => void;
  /** Saves a copy now. */
  save: () => Promise<SaveResult>;
  /** The copies of every install of this person, whatever `isEnabled` says. */
  find: () => Promise<FoundBackups>;
  /** Counts the changes of the data. Read it as you ask the person, and hand it to `restore`. */
  changeCount: () => number;
  /** Replaces every row with the copy's, and turns the backup on where nobody chose yet. The person
   * agreed to lose the data as it was at `agreedChanges`: a later change stops it. */
  restore: (backup: BackupFile, agreedChanges: number) => Promise<RestoreResult>;
  /** Puts back the data from before the last restore, and the choice the person had made. It stops at
   * a change since the restore, or since the `agreedChanges` of a person who was asked. */
  undoRestore: (agreedChanges?: number) => Promise<UndoResult>;
  /** Turns the backup on or off. Off keeps the copies. */
  setEnabled: (isEnabled: boolean) => void;
  /** Turns the backup off, and deletes the copies of every install. It throws `CopiesNotListedError`
   * when it could not ask which there are. */
  deleteAll: () => Promise<DeleteResult>;
  /** Deletes the copies at these paths at once, ahead of a save that waits, and leaves the switch as
   * it is. It throws when one stays. */
  deleteCopies: (paths: readonly string[]) => Promise<void>;
  /** For an app that has just deleted its data: at once it turns the backup off and ends a restore
   * that waits, then it deletes what an undo holds. It throws when that stays. The copies stay. */
  forgetData: () => Promise<void>;
};
/** Keeps copies of the app's database in the person's own cloud folder, and restores one. */
export declare function createBackup<Database extends BackupConnection>({ connection, sqlite, cloud, migrations, emptyTables, leaveOut, prepare, isBusy, isEmpty, newestAt, storage, appState, onRestored, onError }: BackupOptions<Database>): Backup;
/** `deleteAll` could not ask the cloud what it holds, so nobody knows whether a copy is there. */
export declare class CopiesNotListedError extends Error {
  constructor(cause: unknown);
}
export { type Backup, type BackupCloud, type BackupConnection, type BackupFile, type BackupOperation, type BackupOptions, type BackupRow, type BackupSQLiteModule, type BackupState, DEFAULT_BACKUP_STATE, type DeleteResult, type FoundBackups, type RestoreResult, type SaveResult, type UndoResult, backupStateSchema };