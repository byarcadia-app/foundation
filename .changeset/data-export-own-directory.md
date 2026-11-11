---
"@byarcadia-app/data-export": patch
---

`exportDataFile` writes each export into a directory of its own inside the cache, unique to the call, and deletes the whole directory once the share settles. Two exports of one file name no longer delete each other's file while a share sheet is open. The file keeps the name the app gave it. `DataExportFileSystem` now asks for the module's `Directory` class, which expo-file-system exports, and `DataExportDirectory` types it.
