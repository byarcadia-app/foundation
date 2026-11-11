import * as core from "zod/v4/core";
/** What importing a file gives: its payload, an older file whole, or why there is none. */
type DataFileImport<Data, OlderData> = {
  kind: "canceled";
} | {
  kind: "readable";
  data: Data;
} | {
  kind: "older";
  data: OlderData;
} | {
  kind: "newer";
} | {
  kind: "unreadable";
};
/** The calls the Package makes on a file of the app's expo-file-system module. */
type DataExportFile = {
  readonly uri: string;
  readonly exists: boolean;
  create: (options: {
    overwrite: boolean;
  }) => void;
  write: (content: string) => void;
  delete: () => void;
};
/** The calls the Package makes on a directory of the app's expo-file-system module. */
type DataExportDirectory = {
  readonly exists: boolean;
  create: () => void;
  delete: () => void;
};
/** What a picked file offers: its text. */
type DataExportPicked = {
  text: () => Promise<string>;
};
/**
 * The calls the Package makes on the app's expo-file-system module, which the app passes in whole.
 * `Directory` is the module's own directory class, so `Paths.cache`, `Directory` and `File` agree on
 * its type.
 */
type DataExportFileSystem<Directory extends DataExportDirectory> = {
  Directory: new (parent: Directory, name: string) => Directory;
  File: {
    new (directory: Directory, name: string): DataExportFile;
    pickFileAsync: (options: {
      mimeTypes: string[];
    }) => Promise<{
      canceled: true;
    } | {
      canceled: false;
      result: DataExportPicked;
    }>;
  };
  Paths: {
    cache: Directory;
  };
};
type DataFileConfig<Directory extends DataExportDirectory, Schema extends core.$ZodType<unknown, object>, Older extends core.$ZodType> = {
  /** The app's `expo-file-system` module: `import * as fileSystem from "expo-file-system"`. */
  fileSystem: DataExportFileSystem<Directory>;
  /** The version of the shape the app writes, a whole number. */
  version: number;
  /**
   * The schema of the current payload, without `version` and `exportedAt`: the Package writes the
   * envelope and strips it on read.
   */
  schema: Schema;
  /**
   * The schema of the whole file an earlier version wrote, a union when there are several. Its
   * `version` need not be a number. Without it, a file of an earlier version is unreadable.
   */
  older?: Older;
};
type ExportDataFileOptions<Schema extends core.$ZodType> = {
  /** The name of the file the person sees in the share sheet, `.json` included. */
  fileName: string;
  /** The app's data, typed as the schema's input. A `version` or `exportedAt` field of its own never reaches the file. */
  payload: core.input<Schema>;
  /** The time written as `exportedAt`, an ISO string. Defaults to now. */
  now?: Date;
};
type DataFile<Schema extends core.$ZodType, Older extends core.$ZodType> = {
  /**
   * Writes `{ version, exportedAt, ...payload }` as JSON to a file named `fileName` in a directory of
   * its own in the cache, opens the share sheet on it and deletes the directory once the sheet closes
   * or fails. Resolves with whether the person shared it; Android always reports a share.
   */
  exportDataFile: (options: ExportDataFileOptions<Schema>) => Promise<{
    shared: boolean;
  }>;
  /**
   * Opens the system picker for a JSON file and reads it: `readable` with the payload of a current
   * file, `older` with the whole file `older` parses, `newer` for a later version, `unreadable` for
   * the rest. A file parses whole or not at all.
   */
  importDataFile: () => Promise<DataFileImport<core.output<Schema>, core.output<Older>>>;
};
/** The file a person exports and imports back: its format declared once, a share sheet and a JSON pick. */
export declare function createDataFile<Directory extends DataExportDirectory, Schema extends core.$ZodType<unknown, object>, Older extends core.$ZodType = core.$ZodNever>(config: DataFileConfig<Directory, Schema, Older>): DataFile<Schema, Older>;
export type { DataExportDirectory, DataExportFile, DataExportFileSystem, DataExportPicked, DataFile, DataFileConfig, DataFileImport, ExportDataFileOptions };