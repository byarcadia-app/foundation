import { t as BackupCloud } from "./options.js";
/** The person's cloud folder in a test: files in memory, by path. */
type FakeCloud = BackupCloud & {
  /** The files by path, such as `/backup_1798819356466_myd6lmiahwmddcp6_1769904000000.db`. */
  files: Map<string, Uint8Array>;
  /** `false` answers as a phone with iCloud off or signed out. */
  isAvailable: boolean;
  /** Empties the folder, turns iCloud on and puts back each call a test replaced. */
  reset: () => void;
};
/** A fresh fake of the cloud folder, for a test that hands it to `createBackup` itself. */
export declare function createFakeCloud(): FakeCloud;
/**
 * The fake the app's test config serves in place of react-native-cloud-storage: code that imports
 * the SDK's `CloudStorage` gets this one. A test resets it before it runs.
 */
export declare const CloudStorage: FakeCloud;
export type { FakeCloud };