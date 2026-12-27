# Trial notice

Part of the `byarcadia-app-reminders` skill. Read it to add a trial-end notice.

## Wire the trial notice

Do this when the app sells a free trial.

1. Read the app's store state for the trial's end and whether it renews, and its i18n copy for the
   notice: when the trial ends and what is billed then, with no offer and no other plan.
2. Add `trialNotice: { href }` to the `createReminders` config, and export `idPrefix` and the
   `href` as constants.
3. Call `applyTrialNotice` in an effect of the layout every signed-in screen shares, once the store
   has answered and the permission is read. Pass `null` for `trialEndsAt` when the trial no longer
   renews. The app passes `trialEndsAt`; the Package never reads the store.
4. Run the app on a device with a trial a day and a few minutes ahead: the notice arrives.

## Trial notice

`createReminders` schedules the one notice that a free trial is about to end when its config has
`trialNotice`. The returned object has `applyTrialNotice` then, and only then: a config without
`trialNotice` returns no such function, and the type says so.

```ts
// src/modules/reminders/reminders.ts
export const REMINDER_ID_PREFIX = "reminder:";
export const TRIAL_NOTICE_HREF = "/(app)/(tabs)/settings";

export const {
  applyReminder,
  applyTrialNotice,
  rescheduleStoredReminder,
  requestReminderPermission,
  useReminderPermission,
} = createReminders({
  notifications: Notifications,
  idPrefix: REMINDER_ID_PREFIX,
  content: () => ({ body: i18n.t("reminder.body") }),
  storage: {
    read: () => getStored("reminder"),
    write: (setting) => setStored("reminder", setting),
  },
  trialNotice: { href: TRIAL_NOTICE_HREF },
});
```

Mount the call once, in the layout every signed-in screen shares, from the store's state and the
permission the app already reads:

```tsx
const { permission } = useReminderPermission();
const { isPremiumKnown, trialEndsAt, willRenew } = usePremium(); // the app's store state
const priceLabel = useAnnualPriceLabel();

useEffect(() => {
  // Until the store answers, "no trial" is a default, and acting on it would cancel a real one.
  if (!isPremiumKnown || permission === null) {
    return;
  }
  applyTrialNotice({
    // A trial cancelled in the store still runs to its end, and needs no notice about it.
    trialEndsAt: willRenew === false ? null : trialEndsAt,
    isPermissionGranted: permission.granted,
    content: { body: i18n.t("trial.notice.body", { price: priceLabel }) },
  }).catch(report);
}, [isPremiumKnown, trialEndsAt, willRenew, permission, priceLabel]);
```

| field                 | type                     |                                                                  |
| --------------------- | ------------------------ | ---------------------------------------------------------------- |
| `trialEndsAt`         | `Date \| string \| null` | on each call: the trial's end, or the ISO string; `null` is none |
| `isPermissionGranted` | `boolean`                | on each call: the permission the app holds                       |
| `content`             | the SDK's content        | on each call: what the notice shows, typed as the SDK types it   |

- The notice lands a day before the trial ends, at the same time of day. A time between 22:00 and
  08:00 moves back to the latest 20:00 before it: earlier, never later, so the notice always comes
  at least a day ahead.
- Each call states the whole truth. It cancels the notice, then schedules one only for a date still
  ahead and with the permission, so a call with no trial, no permission or a past date leaves none.
- The id is `<idPrefix>trial-end`, and the call cancels that one id and nothing else. It runs in the
  same queue as the rhythm: see
  [Ids and the queue](dated-reminders.md#ids-and-the-queue).
- `content` gets `trialNotice.href` added to its `data` as `url`, over any `url` it carries. The
  notice is a date trigger, so it does not repeat.
