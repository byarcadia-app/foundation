# @byarcadia-app/backup

## 0.1.2

### Patch Changes

- 4b6b45c: When the app closes during an undo, after the rows are back and before `onRestored("undo")` has
  returned, the next launch calls it and returns the switch to where the undo puts it. It may
  therefore run twice for one undo: make it safe to run a second time. A throw from it still goes to
  `onError`, and no launch repeats it. Not breaking: the options and results keep their shape. The
  stored state and `BackupState` gain `unfinishedUndo`, which a state stored without it reads as
  `null`; an app that builds a `BackupState` by hand adds `unfinishedUndo: null`.

## 0.1.1

### Patch Changes

- 2ca1c3e: When the app closes during a restore before `onRestored` has returned, the next launch calls
  `onRestored("copy")`, so what the app sets there follows the restored rows. It may therefore run
  twice for one restore: make it safe to run a second time. A throw from it still goes to `onError`,
  and no launch repeats it. Not breaking: the options, the results and the stored state keep their
  shape.

## 0.1.0

### Minor Changes

- 8eea1b6: First release. `createBackup(options)` takes the app's expo-sqlite connection and module, its react-native-cloud-storage `CloudStorage`, its Drizzle migrations and a storage entry, and returns `start`, `save`, `find`, `changeCount`, `restore`, `undoRestore`, `setEnabled`, `deleteAll`, `deleteCopies` and `forgetData`. Nothing is saved until `setEnabled(true)` passes on the person's answer, or they bring a copy back, nor while the app's tables hold no row, unless the app's own `isEmpty` says otherwise. Over a database file that did not open, `createBackup` throws nothing, and answers `busy` where it would read or replace rows. `backupStateSchema` and `DEFAULT_BACKUP_STATE` make the storage entry. `./testing` exports `createFakeCloud` and the `CloudStorage` an app's test config serves in place of the SDK.
