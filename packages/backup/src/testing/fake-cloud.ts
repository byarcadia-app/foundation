import type { BackupCloud } from "#src/backup/options.ts";

/** The person's cloud folder in a test: files in memory, by path. */
export type FakeCloud = BackupCloud & {
  /** The files by path, such as `/backup_1798819356466_myd6lmiahwmddcp6_1769904000000.db`. */
  files: Map<string, Uint8Array>;
  /** `false` answers as a phone with iCloud off or signed out. */
  isAvailable: boolean;
  /** Empties the folder, turns iCloud on and puts back each call a test replaced. */
  reset: () => void;
};

const missing = (path: string): Promise<never> => Promise.reject(new Error(`No file at ${path}`));

function freshCloud(self: () => FakeCloud): Omit<FakeCloud, "reset"> {
  return {
    files: new Map(),
    isAvailable: true,
    isCloudAvailable: () => Promise.resolve(self().isAvailable),
    readdir: (path) => {
      const folder = path.endsWith("/") ? path : `${path}/`;
      const names = [...self().files.keys()].flatMap((file) => {
        const name = file.slice(folder.length);
        return file.startsWith(folder) && !name.includes("/") ? [name] : [];
      });
      return Promise.resolve(names);
    },
    readFile: (path) => {
      const bytes = self().files.get(path);
      return bytes === undefined ? missing(path) : Promise.resolve(new Uint8Array(bytes));
    },
    writeFile: (path, bytes) => {
      self().files.set(path, new Uint8Array(bytes));
      return Promise.resolve();
    },
    unlink: (path) => (self().files.delete(path) ? Promise.resolve() : missing(path)),
  };
}

/** A fresh fake of the cloud folder, for a test that hands it to `createBackup` itself. */
export function createFakeCloud(): FakeCloud {
  const fake: FakeCloud = {
    ...freshCloud(() => fake),
    reset: () => {
      Object.assign(
        fake,
        freshCloud(() => fake),
      );
    },
  };
  return fake;
}

/**
 * The fake the app's test config serves in place of react-native-cloud-storage: code that imports
 * the SDK's `CloudStorage` gets this one. A test resets it before it runs.
 */
export const CloudStorage: FakeCloud = createFakeCloud();
