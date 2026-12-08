---
"@byarcadia-app/data-export": patch
---

The README and the agent skill show their examples in the Layers of a Consumer App's `src/` (ADR 0012): the data file lives in the backup module, `src/modules/backup/data-file.ts`, beside the export and the import. The skill keeps the layout an app already has and never moves its files. No API changes.
