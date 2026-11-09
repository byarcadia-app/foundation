---
"@byarcadia-app/analytics": minor
---

**Breaking:** `createAnalytics` takes the analytics switch as one `storage: { read, write }` pair, in place of `isEnabled` and `setEnabled`. `AnalyticsStorage` types it.

```diff
- isEnabled: () => getStored("analyticsEnabled"),
- setEnabled: (isEnabled) => setStored("analyticsEnabled", isEnabled),
+ storage: {
+   read: () => getStored("analyticsEnabled"),
+   write: (isEnabled) => setStored("analyticsEnabled", isEnabled),
+ },
```
