# Notification tap

Part of the `byarcadia-app-reminders` skill. Read it to open a screen from a notification.

## Wire the tap

Do this when the app opens a screen from a notification.

1. Read the app's first-run gate and its router.
2. Create the tap hook in a module of its own, `src/modules/reminders/notification-tap.ts`. With a
   trial notice, pass the same `href` as its `trialNotice`.
3. Mount the tap hook in the layout a cold start from a tap reaches, one that renders after the
   first-run gate opens. `navigate` calls the router, `isGateOpen` reads the gate, and `onTap`
   calls the app's tracking by the ids it picks, if it has any: `<idPrefix>trial-end` for the
   notice, ids under `<idPrefix>rhythm-` for the rhythm and under `<idPrefix>dated-` for the dated
   window.
4. Run the app on a device and tap a notification that carries `href`: it opens `href` once.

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
