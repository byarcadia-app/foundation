# @byarcadia-app/data-export

The file a person exports and imports back, for Expo apps, on the app's own
[expo-file-system](https://docs.expo.dev/versions/latest/sdk/filesystem/). `createDataFile` declares
the file's format once: its version and the zod schema of its payload. `exportDataFile` writes the
payload as a versioned JSON file, opens the share sheet on it and deletes the file after;
`importDataFile` opens the system picker for a JSON file and reads it, telling a file of a newer
version from an older one and from an unreadable one. The app keeps its payload, its import plan
and its merge.

## Install

```bash
pnpm add @byarcadia-app/data-export zod
pnpm expo install expo-file-system
```

## Peers

| peer dependency | version |
| --------------- | ------- |
| `react-native`  | >= 0.88 |
| `zod`           | ^4.0.0  |

## Setup

The app installs expo-file-system and passes the module in. The Package never imports it: the SDK's
peer is all of `expo`, so its version follows the app's Expo SDK. The app builds the data it
exports and merges the data it imports; the Package holds neither.

```ts
// src/modules/backup/data-file.ts
import { createDataFile } from "@byarcadia-app/data-export";
import * as fileSystem from "expo-file-system";
import * as z from "zod/mini";

// The current payload only: the Package writes `version` and `exportedAt` and strips them on read.
const backup = z.object({ notes: z.array(note) });

// The whole file the first version wrote, whose `version` is a string.
const backupV1 = z.object({
  version: z.literal("1.0"),
  data: z.object({ notes: z.array(noteV1) }),
});

export const { exportDataFile, importDataFile } = createDataFile({
  fileSystem,
  version: 2,
  schema: backup,
  older: backupV1,
});
```

```ts
// src/modules/backup/export.ts
import { exportDataFile } from "./data-file";

export async function exportJournal(now = new Date()) {
  const journal = await getJournal(db);
  const { shared } = await exportDataFile({
    fileName: `my-app-${now.toISOString().slice(0, 10)}.json`,
    payload: toBackup(journal), // typed from the schema: a `Map` or an older shape does not compile
    now,
  });

  if (shared) {
    track("journal_exported");
  }
}
```

```ts
// src/modules/backup/import.ts
import { importDataFile } from "./data-file";

export async function importJournal() {
  const imported = await importDataFile();
  switch (imported.kind) {
    case "readable":
      return mergeJournal(db, planBackup(imported.data)); // the app's own plan and merge
    case "older":
      return mergeJournal(db, planBackup(upgradeBackupV1(imported.data))); // the app turns it into the current shape
    default:
      return imported; // "canceled"; "newer": ask the person to update; "unreadable": say the file is damaged
  }
}
```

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

## importDataFile

`importDataFile()` opens the system picker for a JSON file and resolves one of:

| result                       | when                                                                                |
| ---------------------------- | ----------------------------------------------------------------------------------- |
| `{ kind: "canceled" }`       | the person backed out of the picker                                                 |
| `{ kind: "readable", data }` | the file's `version` is the current one and `schema` parses its payload             |
| `{ kind: "older", data }`    | any other file that `older` parses whole                                            |
| `{ kind: "newer" }`          | the file's `version` is a whole number greater than the current one                 |
| `{ kind: "unreadable" }`     | the text is not JSON, or the schema refuses the file, or there is no `older` for it |

- A file of a later version reads as `newer` before any schema sees it, so an app that has not
  updated says "update", never "damaged".
- `data` of `readable` is the output of `schema`, so a `transform` or a default applies. `data` of
  `older` is the output of `older` for the whole file; its `version` need not be a number, as a
  first shape's `"1.0"` was. Turning it into the current shape stays the app's.
- A file parses whole or not at all: a partly damaged backup is suspect, and no part of it is
  returned.
- `exportedAt` is not in the result.

## Errors

The Package reports nothing and shows nothing; it has no `onError`. `importDataFile` throws nothing
for a bad file: it is a result, and the app shows a message for `newer` and for `unreadable`.

A throw from the app's expo-file-system module or from the share sheet reaches the caller of
`exportDataFile` or `importDataFile`: a failed write or share, or a picker that fails. The
directory of an export is deleted first. The app reports it, with `error-reporting` or its own
handler, and shows its own message.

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

## Agent skill

The Package ships an agent skill for the Consumer App's coding agent,
`skills/byarcadia-app-data-export/`, beside `CHANGELOG.md`. It covers the setup in an Expo Router
app, the errors and the migration between versions, for the version installed. Link it into the
app's `.agents/skills/` and `.claude/skills/` once:

```bash
pnpm dlx skills@1.10.0 sync -a claude-code -y
```

The link points into `node_modules`, so each later install of the Package brings its own skill.

## Source

The code comes from Grateful Me at
[`2776e746`](https://github.com/byarcadia-app/grateful-me-app-v2/commit/2776e746bd34ed388565d9935d05118a8c7c58d5):
`src/modules/backup/utils/backup-file.ts` (`readBackup`), `src/modules/backup/utils/export-journal.ts`
and `src/modules/backup/utils/import-journal.ts`. Grateful Me keeps its own copy, and its schema,
`toBackup`, import plan and merge.

## License

MIT
