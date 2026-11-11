---
"@byarcadia-app/reminders": minor
---

**Breaking:** `createReminders` owns the trial notice, and `createTrialNotice` is gone. Pass `trialNotice: { href }` to `createReminders` and call the `applyTrialNotice` it returns; a config without `trialNotice` returns none. The app declares `idPrefix` once, and the Package splits it: the rhythm's ids are `<idPrefix>rhythm-<n>` and the notice's is `<idPrefix>trial-end`, so a cancel reaches only its own. `applyReminder`, `rescheduleStoredReminder` and `applyTrialNotice` share one serial queue, which has no timeout: a step whose SDK call never settles holds the steps after it. The `notifications` you pass must now carry the date trigger as expo-notifications does (`SchedulableTriggerInputTypes.DATE`).

```diff
- export const { applyReminder } = createReminders({ notifications, idPrefix: "reminder:", content, storage });
- export const { applyTrialNotice } = createTrialNotice({
-   notifications,
-   idPrefix: "trial:",
-   reminderIdPrefix: "reminder:",
-   href: "/settings",
- });
+ export const { applyReminder, applyTrialNotice } = createReminders({
+   notifications,
+   idPrefix: "reminder:",
+   content,
+   storage,
+   trialNotice: { href: "/settings" },
+ });
```

Notifications scheduled under the old ids, `reminder:<n>` and `trial:end`, are not reached by the new cancels: apply the rhythm and the notice again once after the update, and cancel the old ids if you must. `TrialNoticeConfig`, `TrialNotice` and `reminderIdPrefix` are removed.

A permission read that `useReminderPermission` makes on mount or on a return to the foreground and that fails with no `onError` is now dropped, where it was rethrown on a later task and ended a release build. With an `onError` that throws, the throw is still rethrown, as is a throw from `onTap`.
