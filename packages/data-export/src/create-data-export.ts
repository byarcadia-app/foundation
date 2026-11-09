import { Share } from "react-native";

/** The calls the Package makes on a file of the app's expo-file-system module. */
export type DataExportFile = {
  readonly uri: string;
  readonly exists: boolean;
  create: (options: { overwrite: boolean }) => void;
  write: (content: string) => void;
  delete: () => void;
};

/** What a picked file offers: its text. */
export type DataExportPicked = { text: () => Promise<string> };

/**
 * The calls the Package makes on the app's expo-file-system module, which the app passes in whole.
 * `Directory` is the module's own directory class, so `Paths.cache` and `File` agree on its type.
 */
export type DataExportFileSystem<Directory> = {
  File: {
    new (directory: Directory, name: string): DataExportFile;
    pickFileAsync: (options: {
      mimeTypes: string[];
    }) => Promise<{ canceled: true } | { canceled: false; result: DataExportPicked }>;
  };
  Paths: { cache: Directory };
};

export type DataExportConfig<Directory> = {
  /** The app's `expo-file-system` module: `import * as fileSystem from "expo-file-system"`. */
  fileSystem: DataExportFileSystem<Directory>;
};

export type ExportDataFileOptions = {
  /** The name of the file the person sees in the share sheet, `.json` included. */
  fileName: string;
  /** The version of the shape the app writes, a whole number. */
  version: number;
  /** The app's data. A `version` or `exportedAt` field of its own never reaches the file. */
  payload: object;
  /** The time written as `exportedAt`, an ISO string. Defaults to now. */
  now?: Date;
};

export type PickDataFileResult = { kind: "canceled" } | { kind: "picked"; text: string };

export type DataExport = {
  /**
   * Writes `{ version, exportedAt, ...payload }` as JSON to a temp file in the cache, opens the share
   * sheet on it and deletes the file once the sheet closes or fails. Resolves with whether the person
   * shared it; Android always reports a share.
   */
  exportDataFile: (options: ExportDataFileOptions) => Promise<{ shared: boolean }>;
  /** Opens the system picker for a JSON file and resolves with its text, for `readDataFile`. */
  pickDataFile: () => Promise<PickDataFileResult>;
};

/** The file a person exports and imports back: a temp file in the share sheet, and a JSON pick. */
export function createDataExport<Directory>(config: DataExportConfig<Directory>): DataExport {
  const { File, Paths } = config.fileSystem;

  async function exportDataFile({
    fileName,
    version,
    payload,
    now = new Date(),
  }: ExportDataFileOptions): Promise<{ shared: boolean }> {
    const file = new File(Paths.cache, fileName);

    try {
      file.create({ overwrite: true });
      // The envelope leads the file, and wins over a field of the same name in the payload.
      const envelope = { version, exportedAt: now.toISOString() };
      file.write(JSON.stringify({ ...envelope, ...payload, ...envelope }, null, 2));

      const { action } = await Share.share({ url: file.uri });

      return { shared: action === Share.sharedAction };
    } finally {
      if (file.exists) {
        file.delete();
      }
    }
  }

  async function pickDataFile(): Promise<PickDataFileResult> {
    const picked = await File.pickFileAsync({ mimeTypes: ["application/json"] });
    if (picked.canceled) {
      return { kind: "canceled" };
    }

    return { kind: "picked", text: await picked.result.text() };
  }

  return { exportDataFile, pickDataFile };
}
