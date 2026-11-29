---
"@byarcadia-app/reminders": minor
---

**Breaking:** `applyDatedReminders` takes one `compute` in place of the window and the permission.
In its turn of the queue it reads the permission and calls `compute({ isPermissionGranted })`,
which returns the window or `null`. A read made before the call can no longer land after a newer
call's, so the app drops its own guard against an older call, such as a run counter.

```diff
- const isPermissionGranted = await hasReminderPermission();
- if (run !== latestRun) {
-   return;
- }
- await applyDatedReminders(window, isPermissionGranted);
+ await applyDatedReminders(() => window);
```

Of two calls close together, only the later one's window is written: a call whose turn has not
started when a newer call of the window arrives reads no permission, calls no `compute`, writes
nothing and resolves `"replaced"`. So the call resolves `number | "replaced"`. `compute` runs on a
refusal too, so a rule such as storing the switch as off moves inside it. It returns the window,
not a promise: an async `compute` fails the type check. `DatedWindow<Content>` types it outside the
call.
