# @byarcadia-app/data-export

The file a person exports and imports back, for Expo apps, on the app's own
[expo-file-system](https://docs.expo.dev/versions/latest/sdk/filesystem/). `createDataExport` writes
the app's data as a versioned JSON file, opens the share sheet on it and deletes the file after;
it also opens the system picker for a JSON file and returns its text. `readDataFile` reads that
text with the app's zod schema and tells a file of a newer version from an unreadable one. The
app keeps its schema, its import plan and its merge.

## Install

```bash
pnpm add @byarcadia-app/data-export zod
pnpm expo install expo-file-system
```

## Peers

| peer dependency | version |
| --------------- | ------- |
| `react-native`  | >= 0.86 |
| `zod`           | ^4.0.0  |

## Setup

The app installs expo-file-system and passes the module in. The Package never imports it: the SDK's
peer is all of `expo`, so its version follows the app's Expo SDK. The app builds the data it
exports and merges the data it imports; the Package holds neither.

```ts
// src/utils/data-export.ts
import { createDataExport } from "@byarcadia-app/data-export";
import * as fileSystem from "expo-file-system";

export const { exportDataFile, pickDataFile } = createDataExport({ fileSystem });
```

```ts
// src/modules/backup/export.ts
import { exportDataFile } from "@/utils/data-export";

export const BACKUP_VERSION = 2;

export async function exportJournal(now = new Date()) {
  const journal = await getJournal(db);
  const { shared } = await exportDataFile({
    fileName: `my-app-${now.toISOString().slice(0, 10)}.json`,
    version: BACKUP_VERSION,
    payload: toBackup(journal),
    now,
  });

  if (shared) {
    track("journal_exported");
  }
}
```

```ts
// src/modules/backup/import.ts
import { readDataFile } from "@byarcadia-app/data-export";
import { z } from "zod";

import { pickDataFile } from "@/utils/data-export";

// The whole file, `version` and `exportedAt` included. A union reads an older shape too.
const backup = z.object({
  version: z.literal(2),
  exportedAt: z.iso.datetime(),
  notes: z.array(note),
});

export async function importJournal() {
  const picked = await pickDataFile();
  if (picked.kind === "canceled") {
    return { kind: "canceled" };
  }

  const read = readDataFile(picked.text, { version: BACKUP_VERSION, schema: backup });
  if (read.kind !== "readable") {
    return read; // "newer": ask the person to update; "unreadable": say the file is damaged
  }

  return mergeJournal(db, planBackup(read.data)); // the app's own plan and merge
}
```

## createDataExport

`createDataExport({ fileSystem })` returns `{ exportDataFile, pickDataFile }`. `fileSystem` is the
app's expo-file-system module, whole: the Package calls `Directory`, `File`, `Paths.cache` and
`File.pickFileAsync`.

`exportDataFile(options)` takes:

| field      | type             |                                                               |
| ---------- | ---------------- | ------------------------------------------------------------- |
| `fileName` | `string`         | the name the person sees in the share sheet, `.json` included |
| `version`  | `number`         | the version of the shape the app writes, a whole number       |
| `payload`  | `object`         | the app's data, whatever JSON holds                           |
| `now`      | `Date`, optional | the time written as `exportedAt`; defaults to now             |

- The file holds `{ version, exportedAt, ...payload }` as indented JSON. A `version` or
  `exportedAt` in `payload` is overwritten.
- The file keeps the name the app gave it, in a directory of its own inside the cache, unique to
  the call. Two exports of one file name never delete each other's file. The file is not encrypted,
  so the Package deletes the whole directory in a `finally`, once the sheet closes, whether the
  share succeeded or threw. The copies that remain
  are the ones the person chose to keep.
- It resolves `{ shared: boolean }`: `true` when the person shared the file, `false` when they
  dismissed the sheet. Android reports every close as a share. The app tracks the event, if it has
  one.

`pickDataFile()` opens the system picker for a JSON file and resolves `{ kind: "canceled" }` when
the person backs out, or `{ kind: "picked", text }` with the file's text, for `readDataFile`.

## readDataFile

`readDataFile(text, { version, schema })` parses the text of a file and returns one of:

| result                       | when                                                            |
| ---------------------------- | --------------------------------------------------------------- |
| `{ kind: "readable", data }` | the schema parses the whole file; `data` is the schema's output |
| `{ kind: "newer" }`          | the file's `version` is a whole number greater than `version`   |
| `{ kind: "unreadable" }`     | the text is not JSON, or the schema refuses the file            |

- `version` is the newest the app reads. A file of a later one reads as `newer` before the schema
  sees it, so an app that has not updated says "update", never "damaged".
- `schema` is any zod 4 schema of the whole file, `version` and `exportedAt` included. Its output
  reaches the app as `data`, so a `transform` or a default applies. One union of each shape the app
  has ever written reads the older files; its version need not be a number, as a first shape's
  `"1.0"` was.
- A file parses whole or not at all: a partly damaged backup is suspect, and no part of it is
  returned.

## Errors

The Package reports nothing and shows nothing; it has no `onError`. `readDataFile` throws nothing:
a bad file is a result, and the app shows a message for `newer` and for `unreadable`.

A throw from the app's expo-file-system module or from the share sheet reaches the caller of
`exportDataFile` or `pickDataFile`: a failed write or share, or a picker that fails. The directory
of an export is deleted first. The app reports it, with `error-reporting` or its own handler, and
shows its own message.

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
pnpm dlx skills@1.7.4 experimental_sync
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
