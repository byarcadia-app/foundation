---
"@byarcadia-app/reminders": minor
---

**Breaking:** `Reminders` has a required `applyDatedReminders`. An object the app builds itself and
types as `Reminders`, such as a test double, adds it. What `createReminders` returns has it already,
and a bare `Reminders` annotation still accepts it.

```diff
  const reminders: Reminders = {
    // …the other functions
+   applyDatedReminders: async () => 0,
  };
```

`createReminders` returns `applyDatedReminders(reminders, isPermissionGranted)`, the one writer of a
window of dated reminders, each with its own `date` and `content`. Each call states the whole
window: it cancels every id under `<idPrefix>dated-`, then schedules one date trigger per reminder
still ahead, in date order, while the permission is granted. It schedules at most 64 less what the
Package already holds, the rhythm's triggers and the trial notice, drops the rest from the end, and
resolves how many it scheduled. It runs in the same queue as the rhythm and the trial notice, and no
cancel of one reaches the ids of another.

`Reminders<Content>` takes the SDK's content type, for the entries of `applyDatedReminders`. A bare
`Reminders` defaults it to `never`, and its `applyDatedReminders` takes only `null` or `[]`.
