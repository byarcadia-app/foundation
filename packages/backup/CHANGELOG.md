# @byarcadia-app/backup

## 0.1.0

### Minor Changes

- 8eea1b6: First release. `createBackup(options)` takes the app's expo-sqlite connection and module, its react-native-cloud-storage `CloudStorage`, its Drizzle migrations and a storage entry, and returns `start`, `save`, `find`, `changeCount`, `restore`, `undoRestore`, `setEnabled`, `deleteAll`, `deleteCopies` and `forgetData`. Nothing is saved until `setEnabled(true)` passes on the person's answer, or they bring a copy back, nor while the app's tables hold no row, unless the app's own `isEmpty` says otherwise. Over a database file that did not open, `createBackup` throws nothing, and answers `busy` where it would read or replace rows. `backupStateSchema` and `DEFAULT_BACKUP_STATE` make the storage entry. `./testing` exports `createFakeCloud` and the `CloudStorage` an app's test config serves in place of the SDK.
