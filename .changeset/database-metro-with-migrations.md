---
"@byarcadia-app/database": minor
---

New `@byarcadia-app/database/metro` entry. `withMigrations(config, { migrations })` adds `sql` to a Metro config's `resolver.sourceExts` and a hash of the migrations folder to its `cacheVersion`, so an edited migration reaches the bundle instead of a cached `migrations.js`. It runs on Node, returns a new config and sits inside the app's other Metro wrappers. The README and the Package skill show the `metro.config.js` and the one `babel.config.js` line the app keeps.
