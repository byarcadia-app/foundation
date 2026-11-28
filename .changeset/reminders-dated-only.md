---
"@byarcadia-app/reminders": minor
---

An app whose only reminder is the dated window, such as a golden hour reminder, states no rhythm:
`createReminders` takes a config with no `content` and no `storage`. What it returns then has no
`applyReminder` and no `rescheduleStoredReminder`, and its type is `DatedOnlyReminders<Content>`, or
`DatedOnlyRemindersWithTrialNotice<Content>` with `trialNotice`. `content` and `storage` come
together or not at all: one without the other is a type error.

```diff
  createReminders({
    notifications: Notifications,
    idPrefix: "reminder:",
-   content: () => ({}),
-   storage: { read: () => null, write: () => undefined },
    onError: captureException,
  });
```

An app with a rhythm changes nothing: its config, its object and the `Reminders` type keep every
field they have.
