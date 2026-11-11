---
"@byarcadia-app/database": patch
---

`MigrationGate` checks foreign keys only on a launch whose `migrate` applied a migration. It counts the rows of Drizzle's migrations table before and after the run, so a launch with nothing new skips the full scan and opens sooner, and a violation reaches `onError` once, on the launch that caused it, not at every launch after it. A launch that applies a migration reports a violation as before.
