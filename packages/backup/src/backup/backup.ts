import type { BackupFile } from "#src/backup-file/backup-file.ts";

import type {
  DeleteResult,
  FoundBackups,
  RestoreResult,
  SaveResult,
  UndoResult,
} from "./results.ts";

/** The app's one backup. Over a database file that did not open it saves and restores nothing. */
export type Backup = {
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
