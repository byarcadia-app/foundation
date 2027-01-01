# @byarcadia-app/backup

Copies of an Expo app's SQLite database in the person's own iCloud, with no account and no server,
on the app's own [expo-sqlite](https://docs.expo.dev/versions/latest/sdk/sqlite/) and
[react-native-cloud-storage](https://github.com/kuatsu/react-native-cloud-storage). The app passes
in its connection, its expo-sqlite module, the SDK's `CloudStorage`, its Drizzle migrations and a
storage entry. `createBackup` saves a copy in the background after a change or on request, lists
the copies of every install, brings one back after the app's migrations ran on it in memory, puts
the earlier data back on "Undo", and deletes the copies. It draws nothing and holds no words: each
call answers with a plain result. The name and the format of a copy are a contract, which
[Saving copies](skills/byarcadia-app-backup/references/saving.md#the-copy-is-a-contract) states.

## Install

```bash
pnpm add @byarcadia-app/backup react-native-cloud-storage zod
pnpm expo install expo-sqlite
```

## Peers

| peer dependency              | version |
| ---------------------------- | ------- |
| `react-native-cloud-storage` | ^3.3.0  |
| `zod`                        | ^4.0.0  |

## Setup

The app adds the SDK's config plugin, which gives the app the iCloud entitlement and a container of
its own, `iCloud.<bundleIdentifier>`. The Package never imports expo-sqlite, whose own peer is all
of `expo`, nor the SDK: the app hands both in
([ADR 0007](https://github.com/byarcadia-app/foundation/blob/main/docs/adr/0007-the-consumer-app-owns-every-vendor-sdk.md)).

```ts
// app.config.ts
plugins: ["react-native-cloud-storage"],
```

```ts
// src/infra/storage/index.ts
import { backupStateSchema, DEFAULT_BACKUP_STATE } from "@byarcadia-app/backup";

export const { getStored, setStored, useStored } = createStorage(mmkv, {
  backup: { key: "@my-app/backup", schema: backupStateSchema, default: DEFAULT_BACKUP_STATE },
});
```

```ts
// src/modules/backup/backup.ts
import { createBackup } from "@byarcadia-app/backup";
import * as SQLite from "expo-sqlite";
import { AppState } from "react-native";
import { CloudStorage } from "react-native-cloud-storage";

import { db, migrations, prepareCopy } from "@/db";
import { captureException } from "@/infra/error-reporting";
import { queryClient } from "@/infra/query-client";
import { getStored, setStored } from "@/infra/storage";

export const backup = createBackup({
  connection: db.$client,
  sqlite: SQLite,
  cloud: CloudStorage,
  migrations,
  emptyTables: ["drafts"], // rows that stay on the device: the copy holds the table empty
  leaveOut: (copy) => copy.execAsync("DELETE FROM notes WHERE deleted_at IS NOT NULL"),
  prepare: prepareCopy, // the app's migrations and reads, on the copy in memory
  storage: { read: () => getStored("backup"), write: (state) => setStored("backup", state) },
  appState: AppState,
  onRestored: () => void queryClient.resetQueries(),
  onError: (cause, { operation }) => captureException(cause, { operation: `backup.${operation}` }),
});
```

```tsx
// src/modules/backup/backup-saving.tsx
import { useEffect } from "react";

import { backup } from "./backup";

/** Mounted once, inside the migration gate: saves as the person leaves the app. */
export function BackupSaving() {
  useEffect(() => backup.start(), []);
  return null;
}
```

Nothing leaves the device before the person's "OK" to a notice, or their yes to a question where the
data is sensitive: that answer calls `backup.setEnabled(true)`. Until then, and while the app's tables
hold no row, nothing is saved.

`createBackup` never throws for a database file that did not open, so it runs at module scope and the
migration gate still draws its error screen. Over such a file the backup saves and restores nothing:
`save`, `restore` and `undoRestore` answer `busy`.

## Exports

| export                                                               | what it does                                               | docs      |
| -------------------------------------------------------------------- | ---------------------------------------------------------- | --------- |
| `createBackup`                                                       | Saves, lists, brings back and deletes the copies.          | [saving]  |
| `backupStateSchema`, `DEFAULT_BACKUP_STATE`                          | Make the storage entry of the backup's state.              | [saving]  |
| `BackupFile`, `FoundBackups`, `RestoreResult`, `UndoResult`          | Name a copy, and what a restore or an undo answers.        | [restore] |
| `CopiesNotListedError`, `DeleteResult`                               | Tell a cloud that did not answer from a copy that stays.   | [delete]  |
| `BackupCloud`, `BackupConnection`, `BackupSQLiteModule`, `BackupRow` | Type the calls the Package makes on what the app hands in. | [saving]  |
| `BackupOptions`, `BackupState`, `BackupOperation`, `SaveResult`      | Type the options, the stored state, the errors and a save. | [saving]  |
| `createFakeCloud`, `CloudStorage`, `FakeCloud` from `./testing`      | Stand in for the cloud folder in the app's tests.          | [testing] |

[saving]: skills/byarcadia-app-backup/references/saving.md
[restore]: skills/byarcadia-app-backup/references/restoring.md
[delete]: skills/byarcadia-app-backup/references/deleting.md
[testing]: skills/byarcadia-app-backup/references/testing.md

## Errors

The Package shows nothing. A result is no error: `off`, `unavailable`, `busy`, `empty`, `newer`,
`unreadable` and `changed` come back as values, and the app decides what to say.

- A call the app awaits rejects to it, with the data as it was: a save whose upload failed, a copy
  that did not download, SQLite that copied nothing. The app reports it and offers to try again.
- `deleteAll` rejects with `CopiesNotListedError` when the cloud did not say what it holds, so
  nobody knows whether a copy is there. Any other rejection of `deleteAll` or `deleteCopies` means
  a copy stays.
- `onError(cause, { operation })` reports what no caller awaits, with the shape of
  `error-reporting`'s `captureException`. Its operations are `save`, `prune`, `prepare`, `restored`,
  `finish` and `forgetUndo`, and a throw of the app's `onRestored` comes as `restored`. A throw from
  `onError` itself is rethrown on a later task and changes no result.

## Testing

`@byarcadia-app/backup/testing` gives the app's tests a fake of the cloud folder. The app's test
config points `react-native-cloud-storage` at it, so code that imports the SDK runs on Node.
[Testing](skills/byarcadia-app-backup/references/testing.md) shows the config and a test.

## Agent skill

The Package ships its Package skill for the Consumer App's coding agent,
`skills/byarcadia-app-backup/`, beside `CHANGELOG.md`. It covers the setup in an Expo Router app,
what the app decides itself, the docs of each export, the errors and the migration between
versions, for the version installed. Link it into the app's `.agents/skills/` and `.claude/skills/`
once:

```bash
pnpm dlx skills@1.10.0 sync -a claude-code -y
```

The link points into `node_modules`, so each later install of the Package brings its own skill.

## Source

The code comes from a Consumer App at `10b8f2b`: `src/modules/backup/`, its `create-backup.ts`,
`copy-without.ts`, `database-file.ts`, `replace-rows.ts`, `file-name.ts`, `errors.ts`, `types.ts` and
their tests. The wiring the skill shows follows that app's `src/modules/icloud-copy/`,
`src/infra/icloud/` and `src/db/copy-source.ts`.

## License

MIT
