# Testing

Part of the `byarcadia-app-backup` skill. Read it to test code that imports the SDK or calls the
backup.

## Testing

`@byarcadia-app/backup/testing` gives the app's tests a fake of the person's cloud folder, with its
files in memory. It imports no test runner and no native module.

react-native-cloud-storage loads a native module, which Node cannot. The app's test config points the
SDK's name at the fake, so a module that imports `CloudStorage` loads in a test with no `vi.mock`:

```ts
// vitest.config.mts
resolve: {
  alias: [
    // …the app's own aliases
    // The SDK's native module does not load on Node: its `CloudStorage` is the Package's fake.
    { find: /^react-native-cloud-storage$/, replacement: "@byarcadia-app/backup/testing" },
  ],
},
```

The app's code gets the one shared fake, `CloudStorage`, and a test imports the same object from
`@byarcadia-app/backup/testing` to look at it or change it. The fake outlives a test, so each test
resets it first:

```ts
// src/modules/backup/question.test.ts
import { CloudStorage } from "@byarcadia-app/backup/testing";
import { beforeEach, expect, it, vi } from "vitest";

import { askOnce } from "./question";

beforeEach(() => {
  CloudStorage.reset();
  vi.useFakeTimers();
});

it("asks nobody while iCloud is off", async () => {
  CloudStorage.isAvailable = false;
  const show = vi.fn();

  askOnce(show, () => false);
  await vi.runAllTimersAsync();

  expect(show).not.toHaveBeenCalled();
});
```

A test that hands `createBackup` a cloud of its own takes a fresh one: `createFakeCloud()`.

## What the fake holds

A `FakeCloud` has the calls `createBackup` makes, `isCloudAvailable`, `readdir`, `readFile`,
`writeFile` and `unlink`, and:

| field         | what it does                                                                         |
| ------------- | ------------------------------------------------------------------------------------ |
| `files`       | the files by path, such as `/backup_1798819356466_myd6lmiahwmddcp6_1769904000000.db` |
| `isAvailable` | `false` answers as an iPhone with iCloud off or signed out; `true` at the start      |
| `reset()`     | empties the folder, turns iCloud on, and puts back each call a test replaced         |

`readdir(path)` lists the names of the files in that folder. `readFile` and `unlink` reject for a
path that holds no file, as iCloud does. A test replaces a call to make it fail, such as
`CloudStorage.writeFile = () => Promise.reject(new Error("full"))`. The fake holds `CloudStorage`
alone: an app that imports more from the SDK keeps that out of the code its tests load.

## What leaves the phone

The app owns what a copy holds, so its tests save a copy with its own `emptyTables`, `leaveOut` and
`prepare`, over the tables its own migrations built, and read the bytes from `CloudStorage.files`: a
deleted row is not in them, a table of `emptyTables` is empty, and the copy brings the rest back.
Of the app's tests of the backup, this one matters most: it is what leaves the phone.

`createBackup` then needs expo-sqlite in Node. The test stands it in with a module over
`node:sqlite`, in the `vi.mock("expo-sqlite")` of the test, with the calls `BackupSQLiteModule` and
`BackupConnection` list beside the ones the app's Drizzle makes:

- the connection's `databasePath` is a file in a temporary folder: with `emptyTables` or `leaveOut`
  the copy attaches that file, and `:memory:` would attach an empty database;
- `deserializeDatabaseAsync(bytes)` opens a new `DatabaseSync` and calls `deserialize(bytes)` on it;
- `backupDatabaseSync({ sourceDatabase, destDatabase })` deserializes the source's `serialize()` into
  the destination, whose rows become the source's;
- `deleteDatabaseAsync(name)` refuses a file that is not there or still open, as the native one does;
- `node:sqlite` may return a `bigint` or bytes in a row: the stand-in parses each row with zod into
  strings, numbers and `null`.

The bytes of a database in WAL mode open in memory only once bytes 18 and 19 of their header are
`1`, as the Package sets them before it reads a copy; the stand-in's `backupDatabaseSync` sets them
too.
