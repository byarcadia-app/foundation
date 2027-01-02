import type { BackupState } from "#src/state/state.ts";

/** A row as SQLite gives it, for the few columns this reads. */
export type BackupRow = Record<string, string | number | null>;

/** The calls this makes on an expo-sqlite connection. */
export type BackupConnection = {
  /** The path of its file. */
  databasePath: string;
  getFirstSync: (source: string) => BackupRow | null;
  getAllAsync: (source: string) => Promise<BackupRow[]>;
  execAsync: (source: string) => Promise<void>;
  execSync: (source: string) => void;
  runAsync: (source: string, params: string[]) => Promise<{ changes: number }>;
  serializeAsync: () => Promise<Uint8Array>;
  closeAsync: () => Promise<void>;
};

/** The calls this makes on the app's expo-sqlite module. */
export type BackupSQLiteModule<Database extends BackupConnection> = {
  openDatabaseAsync: (name: string, options?: { useNewConnection: boolean }) => Promise<Database>;
  deleteDatabaseAsync: (name: string) => Promise<void>;
  deserializeDatabaseAsync: (bytes: Uint8Array) => Promise<Database>;
  backupDatabaseSync: (databases: { sourceDatabase: Database; destDatabase: Database }) => void;
};

/**
 * The person's own cloud folder, hidden from the Files app: react-native-cloud-storage's
 * `CloudStorage` in its default scope.
 */
export type BackupCloud = {
  isCloudAvailable: () => Promise<boolean>;
  readdir: (path: string) => Promise<string[]>;
  readFile: (path: string, options: { format: "bytes" }) => Promise<Uint8Array>;
  writeFile: (path: string, bytes: Uint8Array, options: { mimeType: string }) => Promise<void>;
  unlink: (path: string) => Promise<void>;
};

export type BackupOperation = "save" | "prune" | "prepare" | "restored" | "finish" | "forgetUndo";

export type BackupOptions<Database extends BackupConnection> = {
  /** The app's one open connection, or what stands in for it when the file did not open. */
  connection: Database;
  /** The app's expo-sqlite module. */
  sqlite: BackupSQLiteModule<Database>;
  /** The app's cloud storage module. */
  cloud: BackupCloud;
  /** The default export of the app's `migrations.js`. */
  migrations: { journal: { entries: readonly { when: number }[] } };
  /** Tables whose rows stay on the device: a copy holds them empty. None by default. */
  emptyTables?: readonly string[];
  /**
   * Deletes from a copy the rows that must not leave the device, such as those a person deleted and
   * can still bring back. It gets the copy in memory, with foreign keys off, and never the app's own
   * connection. No byte of what it deletes is in the copy, and none is saved when it throws.
   */
  leaveOut?: (copy: Database) => Promise<void>;
  /**
   * Brings a copy to the schema of the app and reads it as the app does, in memory, before it
   * replaces the data. A copy it throws on is refused.
   */
  prepare?: (copy: Database) => Promise<void>;
  /** While `true`, such as while the app writes work that is not finished, nothing is saved or restored. */
  isBusy?: () => boolean;
  /**
   * While `true` nothing is saved: an empty copy brings nothing back. By default it is `true` while
   * no table of the app has a row, `emptyTables` and the migrations left out. Pass your own where
   * some rows are not the person's, such as default ones.
   */
  isEmpty?: () => boolean;
  /**
   * When the newest of what the app keeps was made, in epoch milliseconds. A launch copies what is
   * newer than the last copy, which a crash can leave behind.
   */
  newestAt?: () => number | null;
  /** The app's storage entry. */
  storage: { read: () => BackupState; write: (state: BackupState) => void };
  /** React Native's `AppState`. */
  appState: {
    addEventListener: (
      type: "change",
      listener: (status: string) => void,
    ) => { remove: () => void };
  };
  /**
   * The connection holds other rows: those of a copy, or those an undo put back. For a copy, a
   * launch calls it when the app closed before it returned, so it may run twice for one restore.
   */
  onRestored: (from: "copy" | "undo") => void;
  /** A failure nobody awaits, such as a save in the background or an old copy that stays. */
  onError: (cause: unknown, context: { operation: BackupOperation }) => void;
};
