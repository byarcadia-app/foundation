---
"@byarcadia-app/data-export": minor
---

**Breaking:** `createDataFile({ fileSystem, version, schema, older? })` declares the file format once and replaces `createDataExport`, `readDataFile` and `pickDataFile`. It returns `exportDataFile` and `importDataFile`. `schema` describes the current payload only: the Package owns the envelope `{ version, exportedAt }`, writes it and strips it on read. `exportDataFile({ fileName, payload, now? })` no longer takes a `version`, and types `payload` as the schema's input, so a `Map` or a typed shape of an older version fails to compile. `importDataFile()` opens the picker and reads the file in one call, resolving `canceled`, `readable`, `older`, `newer` or `unreadable`. The optional `older` zod schema, a union when there are several, parses a whole file an earlier version wrote, such as one with a string `version`. The types that only served the old functions, `DataExport`, `DataExportConfig`, `DataFileRead`, `PickDataFileResult` and `ReadDataFileOptions`, are gone; `DataFile`, `DataFileConfig` and `DataFileImport` replace them.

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
