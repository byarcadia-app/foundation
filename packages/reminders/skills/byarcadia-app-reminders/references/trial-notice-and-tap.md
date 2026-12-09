# Trial notice and notification tap

Part of the `byarcadia-app-reminders` skill. Read it to add a trial-end notice, or a screen a notification opens.

## Contents

- [Wire the trial notice and the tap](#wire-the-trial-notice-and-the-tap)
- [Trial notice](#trial-notice)
- [Notification tap](#notification-tap)

## Wire the trial notice and the tap

Do this when the app sells a free trial, or opens a screen from a notification.

1. Read the app's store state for the trial's end and whether it renews, its first-run gate, its
   router and its i18n copy for the notice.
2. Add `trialNotice: { href }` to the `createReminders` config, and export `idPrefix` and the
   `href` as constants. Create the tap hook in a module of its own,
   `src/modules/reminders/notification-tap.ts`, with the same `href`.
3. Call `applyTrialNotice` in an effect of the layout every signed-in screen shares, once the store
   has answered and the permission is read. Pass `null` for `trialEndsAt` when the trial no longer
   renews. The app passes `trialEndsAt`; the Package never reads the store.
4. Mount the tap hook in the layout a cold start from a tap reaches, one that renders after the
   first-run gate opens. `navigate` calls the router, `isGateOpen` reads the gate, and `onTap`
   calls the app's tracking by the ids it picks, if it has any: `<idPrefix>trial-end` for the
   notice, ids under `<idPrefix>rhythm-` for the rhythm and under `<idPrefix>dated-` for the dated
   window.
5. Run the app on a device with a trial a day and a few minutes ahead: the notice arrives, and a
   tap opens `href` once.

<!-- README.md#trial-notice -->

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
  same queue as the rhythm: see "Ids and the queue".
- `content` gets `trialNotice.href` added to its `data` as `url`, over any `url` it carries. The
  notice is a date trigger, so it does not repeat.

<!-- /README.md#trial-notice -->

<!-- README.md#notification-tap -->

## Notification tap

`createNotificationTap` returns a hook that handles the person's tap on a notification: it reports
the tap, and opens the one address the app allows. Mount the hook once, in the layout a cold start
from a tap reaches.

```ts
// src/modules/reminders/notification-tap.ts
import { createNotificationTap } from "@byarcadia-app/reminders";
import * as Notifications from "expo-notifications";
import { router } from "expo-router";

import { track } from "@/infra/analytics";
import { getStored } from "@/infra/storage";

import { REMINDER_ID_PREFIX, TRIAL_NOTICE_HREF } from "./reminders"; // the app's `idPrefix` and `href`

export const useNotificationTap = createNotificationTap({
  notifications: Notifications,
  href: TRIAL_NOTICE_HREF,
  isGateOpen: () => getStored("onboardingComplete"),
  navigate: (href) => router.navigate(href),
  // Every notification of the app reaches `onTap`, so the app picks the ones it tracks.
  onTap: (identifier) => {
    if (identifier === `${REMINDER_ID_PREFIX}trial-end`) {
      track("notification_opened", { kind: "trial" });
    } else if (identifier.startsWith(`${REMINDER_ID_PREFIX}rhythm-`)) {
      track("notification_opened", { kind: "reminder" });
    } else if (identifier.startsWith(`${REMINDER_ID_PREFIX}dated-`)) {
      track("notification_opened", { kind: "dated" });
    }
  },
});
```

| field           | type                             |                                                                 |
| --------------- | -------------------------------- | --------------------------------------------------------------- |
| `notifications` | `NotificationTapNotifications`   | the app's `import * as Notifications from "expo-notifications"` |
| `href`          | `string`                         | the one address a tap may open                                  |
| `isGateOpen`    | `() => boolean`                  | the first-run gate, read when a tap arrives                     |
| `navigate`      | `(href) => void`                 | opens the href, such as `router.navigate`; typed as `href` is   |
| `onTap`         | `(identifier) => void`           | optional; called once per tap, for the app's tracking           |
| `onError`       | `(cause, { operation }) => void` | optional; hears an `onTap` that throws, as `"tap"`              |

For a response in the default action, in this order:

1. `onTap` runs once per `identifier@date`. The count is held in the factory, not in the hook, so a
   remount of the layout that holds the same response does not count it again.
2. Only a `data.url` equal to `href` goes on. It is compared and never followed: `data` is whatever
   was scheduled. A tap on a reminder, which carries no address, only opens the app.
3. While `isGateOpen()` is false it stops. The response stays, and `isGateOpen` is read again only
   when a response arrives or the hook mounts: mount the hook in a layout that renders after the
   gate opens, and the next mount navigates. A way in that calls `navigate` on its own skips the
   gate.
4. It clears the response, then calls `navigate(href)`: a remount cannot open the href again.

An action other than the default, such as one from a category the app adds, is ignored whole.

<!-- /README.md#notification-tap -->
