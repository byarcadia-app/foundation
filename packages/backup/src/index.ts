export type { Backup } from "./backup/backup.ts";
export { createBackup } from "./backup/create-backup.ts";
export type {
  BackupCloud,
  BackupConnection,
  BackupOperation,
  BackupOptions,
  BackupRow,
  BackupSQLiteModule,
} from "./backup/options.ts";
export type {
  DeleteResult,
  FoundBackups,
  RestoreResult,
  SaveResult,
  UndoResult,
} from "./backup/results.ts";
export type { BackupFile } from "./backup-file/backup-file.ts";
export { CopiesNotListedError } from "./errors/copies-not-listed.ts";
export { backupStateSchema, DEFAULT_BACKUP_STATE, type BackupState } from "./state/state.ts";
