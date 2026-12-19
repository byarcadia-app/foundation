# @byarcadia-app/data-export

## 0.2.5

### Patch Changes

- f0a8188: Each export is documented in a Topic file of the Package skill, under
  `skills/byarcadia-app-data-export/references/`. The README holds no export docs: it is the entry page, and
  its Exports table links each export to its Topic file.

## 0.2.4

### Patch Changes

- 1e4d86e: The npm page links to the repository's issues, where a bug or a change is reported. The release carries npm provenance: the registry shows the commit and the workflow run it was built from.

## 0.2.3

### Patch Changes

- c0a287c: The Package skill's description leads with its trigger. The examples name `exportData` and `importData` in place of a journal, and the skill no longer cites an ADR the app cannot read.

## 0.2.2

### Patch Changes

- 2d9b932: The README's Agent skill section runs `pnpm dlx skills@1.10.0 sync -a claude-code -y`, the current `skills sync`, in place of `skills@1.7.4 experimental_sync`.

## 0.2.1

### Patch Changes

- 2a02e71: The README and the agent skill show their examples in the Layers of a Consumer App's `src/` (ADR 0012): the data file lives in the backup module, `src/modules/backup/data-file.ts`, beside the export and the import. The skill keeps the layout an app already has and never moves its files. No API changes.

## 0.2.0

### Minor Changes

- bafea18: **Breaking:** `createDataFile({ fileSystem, version, schema, older? })` declares the file format once and replaces `createDataExport`, `readDataFile` and `pickDataFile`. It returns `exportDataFile` and `importDataFile`. `schema` describes the current payload only: the Package owns the envelope `{ version, exportedAt }`, writes it and strips it on read. `exportDataFile({ fileName, payload, now? })` no longer takes a `version`, and types `payload` as the schema's input, so a `Map` or a typed shape of an older version fails to compile. `importDataFile()` opens the picker and reads the file in one call, resolving `canceled`, `readable`, `older`, `newer` or `unreadable`. The optional `older` zod schema, a union when there are several, parses a whole file an earlier version wrote, such as one with a string `version`. The types that only served the old functions, `DataExport`, `DataExportConfig`, `DataFileRead`, `PickDataFileResult` and `ReadDataFileOptions`, are gone; `DataFile`, `DataFileConfig` and `DataFileImport` replace them.

  ```diff
  - export const { exportDataFile, pickDataFile } = createDataExport({ fileSystem });
  + export const { exportDataFile, importDataFile } = createDataFile({
  +   fileSystem,
  +   version: BACKUP_VERSION,
  +   schema: backup, // the payload only, without `version` and `exportedAt`
  +   older: backupV1, // the whole earlier file, optional
  + });

    await exportDataFile({
      fileName,
  -   version: BACKUP_VERSION,
      payload: toBackup(journal),
    });

  - const picked = await pickDataFile();
  - if (picked.kind === "canceled") {
  -   return picked;
  - }
  - const read = readDataFile(picked.text, { version: BACKUP_VERSION, schema: backup });
  + const imported = await importDataFile(); // "canceled" | "readable" | "older" | "newer" | "unreadable"
  ```

- b2fa031: **Breaking:** the `react-native` peer is `>=0.88`: Expo SDK 58 is the oldest SDK the Package supports, and its tests run on SDK 58's React Native 0.88 and React 19.3. An app on Expo SDK 57 moves to SDK 58 with the Package:

  ```diff
  - "expo": "~57.0.24",
  - "react-native": "0.86.3",
  + "expo": "~58.0.25",
  + "react-native": "0.88.1",
  ```

### Patch Changes

- 863a025: `exportDataFile` writes each export into a directory of its own inside the cache, unique to the call, and deletes the whole directory once the share settles. Two exports of one file name no longer delete each other's file while a share sheet is open. The file keeps the name the app gave it. `DataExportFileSystem` now asks for the module's `Directory` class, which expo-file-system exports, and `DataExportDirectory` types it.

## 0.1.0

### Minor Changes

- bdabebd: First release. `createDataExport({ fileSystem })` takes the app's expo-file-system module and returns `exportDataFile` and `pickDataFile`. `exportDataFile` writes `{ version, exportedAt, ...payload }` to a temp file in the cache, opens the share sheet on it, deletes the file in a `finally`, and resolves whether the person shared it. `pickDataFile` opens the picker for a JSON file and resolves its text, or `canceled`. `readDataFile(text, { version, schema })` parses that text with the app's zod schema and returns `readable`, `newer` or `unreadable`. The app keeps its schema, its import plan and its merge.
