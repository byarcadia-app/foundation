import * as core from "zod/v4/core";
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
type DataExportConfig<Directory extends DataExportDirectory> = {
  /** The app's `expo-file-system` module: `import * as fileSystem from "expo-file-system"`. */
  fileSystem: DataExportFileSystem<Directory>;
};
type ExportDataFileOptions = {
  /** The name of the file the person sees in the share sheet, `.json` included. */
  fileName: string;
  /** The version of the shape the app writes, a whole number. */
  version: number;
  /** The app's data. A `version` or `exportedAt` field of its own never reaches the file. */
  payload: object;
  /** The time written as `exportedAt`, an ISO string. Defaults to now. */
  now?: Date;
};
type PickDataFileResult = {
  kind: "canceled";
} | {
  kind: "picked";
  text: string;
};
type DataExport = {
  /**
   * Writes `{ version, exportedAt, ...payload }` as JSON to a file named `fileName` in a directory of
   * its own in the cache, opens the share sheet on it and deletes the directory once the sheet closes
   * or fails. Resolves with whether the person shared it; Android always reports a share.
   */
  exportDataFile: (options: ExportDataFileOptions) => Promise<{
    shared: boolean;
  }>;
  /** Opens the system picker for a JSON file and resolves with its text, for `readDataFile`. */
  pickDataFile: () => Promise<PickDataFileResult>;
};
/** The file a person exports and imports back: a temp file in the share sheet, and a JSON pick. */
export declare function createDataExport<Directory extends DataExportDirectory>(config: DataExportConfig<Directory>): DataExport;
/** What reading a file's text gives: its payload, or why there is none. */
type DataFileRead<Data> = {
  kind: "readable";
  data: Data;
} | {
  kind: "newer";
} | {
  kind: "unreadable";
};
type ReadDataFileOptions<Schema extends core.$ZodType> = {
  /** The newest version the app reads, a whole number. A file of a later one reads as `newer`. */
  version: number;
  /** The app's schema for the whole file, envelope fields included; one union covers old versions. */
  schema: Schema;
};
/**
 * Reads the text of a file the app exported earlier. A file of a later version is told apart before
 * the schema sees it, so an older app says "update" and never "damaged". A file parses whole or not
 * at all.
 */
export declare function readDataFile<Schema extends core.$ZodType>(text: string, { version, schema }: ReadDataFileOptions<Schema>): DataFileRead<core.output<Schema>>;
export type { DataExport, DataExportConfig, DataExportDirectory, DataExportFile, DataExportFileSystem, DataExportPicked, DataFileRead, ExportDataFileOptions, PickDataFileResult, ReadDataFileOptions };