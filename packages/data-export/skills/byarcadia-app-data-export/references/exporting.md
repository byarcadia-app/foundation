# Exporting data

Part of the `byarcadia-app-data-export` skill. Read it to declare the file's format and let a person export their data.

## createDataFile

`createDataFile({ fileSystem, version, schema, older? })` returns `{ exportDataFile, importDataFile }`.

| field        | type                   |                                                                                               |
| ------------ | ---------------------- | --------------------------------------------------------------------------------------------- |
| `fileSystem` | module                 | the app's expo-file-system module, whole: `Directory`, `File`, `Paths.cache`, `pickFileAsync` |
| `version`    | `number`               | the version of the shape the app writes, a whole number                                       |
| `schema`     | zod 4 schema           | the current payload only, an object; no `version` or `exportedAt`                             |
| `older`      | zod 4 schema, optional | the whole file an earlier version wrote; a union when there are several                       |

Schemas come through `zod/v4/core`, so any zod 4 schema works, `zod/mini` included.

### The envelope

The Package owns the envelope `{ version, exportedAt }`. It writes it ahead of the payload and
strips it before `schema` sees the file, so `schema` describes the payload and nothing else. A
`version` or `exportedAt` in the payload is overwritten on export and stripped on import, so
`schema` must not declare either field.

### exportDataFile

`exportDataFile({ fileName, payload, now? })` takes:

| field      | type              |                                                                                 |
| ---------- | ----------------- | ------------------------------------------------------------------------------- |
| `fileName` | `string`          | the name the person sees in the share sheet, `.json` included                   |
| `payload`  | `z.input<schema>` | the app's data; a `Map`, or a typed shape of an older version, fails to compile |
| `now`      | `Date`, optional  | the time written as `exportedAt`; defaults to now                               |

- The file holds `{ version, exportedAt, ...payload }` as indented JSON.
- The file keeps the name the app gave it, in a directory of its own inside the cache, unique to
  the call. Two exports of one file name never delete each other's file. The file is not encrypted,
  so the Package deletes the whole directory in a `finally`, once the sheet closes, whether the
  share succeeded or threw. The copies that remain are the ones the person chose to keep.
- It resolves `{ shared: boolean }`: `true` when the person shared the file, `false` when they
  dismissed the sheet. Android reports every close as a share. The app tracks the event, if it has
  one.
