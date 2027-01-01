---
"@byarcadia-app/backup": minor
---

First release. `createBackup(options)` takes the app's expo-sqlite connection and module, its react-native-cloud-storage `CloudStorage`, its Drizzle migrations and a storage entry, and returns `start`, `save`, `find`, `changeCount`, `restore`, `undoRestore`, `setEnabled`, `deleteAll`, `deleteCopies` and `forgetData`. `backupStateSchema` and `DEFAULT_BACKUP_STATE` make the storage entry. `./testing` exports `createFakeCloud` and the `CloudStorage` an app's test config serves in place of the SDK.
