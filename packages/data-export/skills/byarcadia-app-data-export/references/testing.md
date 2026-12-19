# Testing an app that uses data-export

Part of the `byarcadia-app-data-export` skill. Read it to write a test of an export or an import.

## Testing

The Package ships no `./testing` entry: it reaches the file system only through the module the app
passes in, and `react-native` only for `Share`. In the app's tests, pass an object of type
`DataExportFileSystem` in place of expo-file-system, and let the app's `react-native` stand-in
answer `Share.share`.

| call                 | the Package passes or reads                                                                   |
| -------------------- | --------------------------------------------------------------------------------------------- |
| `Paths.cache`        | the directory it hands to `new Directory(Paths.cache, name)`                                  |
| `new Directory`      | reads `exists`; calls `create()` and `delete()`; its name is unique per export                |
| `new File`           | `new File(directory, fileName)`; reads `uri`; calls `create({ overwrite: true })` and `write` |
| `File.pickFileAsync` | `{ mimeTypes: ["application/json"] }`; reads `canceled` and `result.text()`                   |
| `Share.share`        | `{ url: file.uri }`; reads `action` against `Share.sharedAction`                              |
