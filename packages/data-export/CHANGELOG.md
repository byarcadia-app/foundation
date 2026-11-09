# @byarcadia-app/data-export

## 0.1.0

### Minor Changes

- bdabebd: First release. `createDataExport({ fileSystem })` takes the app's expo-file-system module and returns `exportDataFile` and `pickDataFile`. `exportDataFile` writes `{ version, exportedAt, ...payload }` to a temp file in the cache, opens the share sheet on it, deletes the file in a `finally`, and resolves whether the person shared it. `pickDataFile` opens the picker for a JSON file and resolves its text, or `canceled`. `readDataFile(text, { version, schema })` parses that text with the app's zod schema and returns `readable`, `newer` or `unreadable`. The app keeps its schema, its import plan and its merge.
