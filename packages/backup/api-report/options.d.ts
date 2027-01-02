import * as z from "zod/mini";
/** What the app keeps in its storage. */
type BackupState = {
  /** The person's choice; `null` until they are asked, and nothing is saved before a `true`. */
  isEnabled: boolean | null;
  /** Names this install's own copies, so no other device overwrites them. */
  installId: string | null;
  /** When the last copy was handed to the cloud, in epoch milliseconds. */
  savedAt: number | null;
  /** The data changed since the last copy, or that copy did not finish: a launch tries again. */
  isPending: boolean;
  /** The data from before the last restore may still be on the device. */
  canUndoRestore: boolean;
  /** Tells the rows of a restore whose `onRestored` has not returned, for the next launch. */
  restoreId: number | null;
  /**
   * An undo whose `onRestored` has not returned, for the next launch: `id` tells its rows, and
   * `isEnabled` is the switch it returns to.
   */
  unfinishedUndo: {
    id: number;
    isEnabled: boolean | null;
  } | null;
};
/**
 * The state as the app's storage entry parses it. A state stored without `restoreId` or
 * `unfinishedUndo` reads it as `null`, nothing under way.
 */
declare const backupStateSchema: z.ZodMiniType<BackupState>;
/** The state of an install that was never asked: the default of the app's storage entry. */
declare const DEFAULT_BACKUP_STATE: BackupState;
/** A row as SQLite gives it, for the few columns this reads. */
type BackupRow = Record<string, string | number | null>;
/** The calls this makes on an expo-sqlite connection. */
type BackupConnection = {
  /** The path of its file. */
  databasePath: string;
  getFirstSync: (source: string) => BackupRow | null;
  getAllAsync: (source: string) => Promise<BackupRow[]>;
  execAsync: (source: string) => Promise<void>;
  execSync: (source: string) => void;
  runAsync: (source: string, params: string[]) => Promise<{
    changes: number;
  }>;
  serializeAsync: () => Promise<Uint8Array>;
  closeAsync: () => Promise<void>;
};
/** The calls this makes on the app's expo-sqlite module. */
type BackupSQLiteModule<Database extends BackupConnection> = {
  openDatabaseAsync: (name: string, options?: {
    useNewConnection: boolean;
  }) => Promise<Database>;
  deleteDatabaseAsync: (name: string) => Promise<void>;
  deserializeDatabaseAsync: (bytes: Uint8Array) => Promise<Database>;
  backupDatabaseSync: (databases: {
    sourceDatabase: Database;
    destDatabase: Database;
  }) => void;
};
/**
 * The person's own cloud folder, hidden from the Files app: react-native-cloud-storage's
 * `CloudStorage` in its default scope.
 */
type BackupCloud = {
  isCloudAvailable: () => Promise<boolean>;
  readdir: (path: string) => Promise<string[]>;
  readFile: (path: string, options: {
    format: "bytes";
  }) => Promise<Uint8Array>;
  writeFile: (path: string, bytes: Uint8Array, options: {
    mimeType: string;
  }) => Promise<void>;
  unlink: (path: string) => Promise<void>;
};
type BackupOperation = "save" | "prune" | "prepare" | "restored" | "finish" | "forgetUndo";
type BackupOptions<Database extends BackupConnection> = {
  /** The app's one open connection, or what stands in for it when the file did not open. */
  connection: Database;
  /** The app's expo-sqlite module. */
  sqlite: BackupSQLiteModule<Database>;
  /** The app's cloud storage module. */
  cloud: BackupCloud;
  /** The default export of the app's `migrations.js`. */
  migrations: {
    journal: {
      entries: readonly {
        when: number;
      }[];
    };
  };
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
  storage: {
    read: () => BackupState;
    write: (state: BackupState) => void;
  };
  /** React Native's `AppState`. */
  appState: {
    addEventListener: (type: "change", listener: (status: string) => void) => {
      remove: () => void;
    };
  };
  /**
   * The connection holds other rows: those of a copy, or those an undo put back. A launch calls it
   * when the app closed before it returned, so it may run twice for one restore or one undo.
   */
  onRestored: (from: "copy" | "undo") => void;
  /** A failure nobody awaits, such as a save in the background or an old copy that stays. */
  onError: (cause: unknown, context: {
    operation: BackupOperation;
  }) => void;
};
export { BackupRow as a, DEFAULT_BACKUP_STATE as c, BackupOptions as i, backupStateSchema as l, BackupConnection as n, BackupSQLiteModule as o, BackupOperation as r, BackupState as s, BackupCloud as t };