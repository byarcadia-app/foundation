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

export async function exportData(now = new Date()) {
  const data = await readAppData(db);
  const { shared } = await exportDataFile({
    fileName: `my-app-${now.toISOString().slice(0, 10)}.json`,
    payload: toBackup(data), // typed from the schema: a `Map` or an older shape does not compile
    now,
  });

  if (shared) {
    track("data_exported");
  }
}
```

```ts
// src/modules/backup/import.ts
import { importDataFile } from "./data-file";

export async function importData() {
  const imported = await importDataFile();
  switch (imported.kind) {
    case "readable":
      return mergeData(db, planBackup(imported.data)); // the app's own plan and merge
    case "older":
      return mergeData(db, planBackup(upgradeBackupV1(imported.data))); // the app turns it into the current shape
    default:
      return imported; // "canceled"; "newer": ask the person to update; "unreadable": say the file is damaged
  }
}
```

## Exports

| export           | what it does                            | docs                                                                       |
| ---------------- | --------------------------------------- | -------------------------------------------------------------------------- |
| `createDataFile` | Declares the file's version and schema. | [Exporting data](skills/byarcadia-app-data-export/references/exporting.md) |

## Errors

The Package reports nothing and shows nothing; it has no `onError`. `importDataFile` throws nothing
for a bad file: it is a result, and the app shows a message for `newer` and for `unreadable`.

A throw from the app's expo-file-system module or from the share sheet reaches the caller of
`exportDataFile` or `importDataFile`: a failed write or share, or a picker that fails. The
directory of an export is deleted first. The app reports it, with `error-reporting` or its own
handler, and shows its own message.

## Testing

The Package ships no `./testing` entry: a test passes an object of its own in place of
expo-file-system. [Testing](skills/byarcadia-app-data-export/references/testing.md) lists what it holds.

## Agent skill

The Package ships its Package skill for the Consumer App's coding agent,
`skills/byarcadia-app-data-export/`, beside `CHANGELOG.md`. It covers the setup in an Expo Router app, the docs of each export, the errors and the migration between versions, for the version installed. Link it into the
app's `.agents/skills/` and `.claude/skills/` once:

```bash
pnpm dlx skills@1.10.0 sync -a claude-code -y
```

The link points into `node_modules`, so each later install of the Package brings its own skill.

## Source

The code comes from Grateful Me at
`2776e746`:
`src/modules/backup/utils/backup-file.ts` (`readBackup`), `src/modules/backup/utils/export-journal.ts`
and `src/modules/backup/utils/import-journal.ts`. Grateful Me keeps its own copy, and its schema,
`toBackup`, import plan and merge.

## License

MIT
