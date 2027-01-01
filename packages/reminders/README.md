# @byarcadia-app/reminders

Local reminders for Expo apps, on the app's own
[expo-notifications](https://docs.expo.dev/versions/latest/sdk/notifications/). The person picks a
rhythm and a time; `createReminders` stores it, schedules it, puts it back on every launch, and
reads the notification permission without ever asking for it unprompted. The same factory schedules
a window of dated reminders, each with its own date and content, with or without a rhythm, and with
`trialNotice` in its config the notice that a free trial is about to end. `createNotificationTap`
handles a tap on a notification.

## Install

```bash
pnpm add @byarcadia-app/reminders zod
pnpm expo install expo-notifications
```

## Peers

| peer dependency | version |
| --------------- | ------- |
| `react`         | ^19.0.0 |
| `react-native`  | >= 0.88 |
| `zod`           | ^4.0.0  |

## Setup

The app installs expo-notifications, sets its notification handler at module scope in its root
layout, and passes the module in. The Package never imports expo-notifications: the SDK's peer is
all of `expo`, so its version follows the app's Expo SDK.

The rhythm is an entry of the app's storage registry, `null` by default:

```ts
// src/infra/storage/index.ts
export const { getStored, setStored, useStored } = createStorage(mmkv, {
  reminder: { key: "@my-app/reminder", schema: z.nullable(reminderSettingSchema), default: null },
});
```

```ts
// src/modules/reminders/reminders.ts
import { createReminders } from "@byarcadia-app/reminders";
import * as Notifications from "expo-notifications";

import { getStored, setStored, useStored } from "@/infra/storage";
import { i18n } from "@/localization";

export const useStoredReminder = () => useStored("reminder")[0];

export const {
  applyReminder,
  rescheduleStoredReminder,
  requestReminderPermission,
  useReminderPermission,
} = createReminders({
  notifications: Notifications,
  idPrefix: "reminder:",
  content: () => ({ body: i18n.t("reminder.body") }),
  storage: {
    read: () => getStored("reminder"),
    write: (setting) => setStored("reminder", setting),
  },
});
```

The module's entry exports what the screens and the root layout call:

```ts
// src/modules/reminders/index.ts
export {
  applyReminder,
  requestReminderPermission,
  rescheduleStoredReminder,
  useReminderPermission,
  useStoredReminder,
} from "./reminders";
```

```tsx
// src/app/_layout.tsx
import * as Notifications from "expo-notifications";

import { rescheduleStoredReminder } from "@/modules/reminders";

// Without a handler, a reminder that arrives while the app is open shows nothing.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

rescheduleStoredReminder().catch(report);
```

## Exports

<!-- oxfmt-ignore -->
| export | what it does | docs |
| --- | --- | --- |
| `createReminders` | Schedules the rhythm and dated reminders. | [create] |
| `reminderSettingSchema` | Parses a stored rhythm. | [create] |
| `REMINDER_CADENCES` | Lists the cadences. | [create] |
| `WEEKDAYS` | Lists the days, Monday first. | [create] |
| `rhythmCovers` | Tells whether a rhythm covers a day. | [create] |
| `withWeekday` | Adds a day to a rhythm. | [create] |
| `reminderTimeToDate` | Turns a time into a picker's `Date`. | [create] |
| `reminderTimeFromDate` | Reads the time from a picker's `Date`. | [create] |
| `createNotificationTap` | Handles a tap on a notification. | [tap] |

[create]: skills/byarcadia-app-reminders/references/rhythm.md
[tap]: skills/byarcadia-app-reminders/references/notification-tap.md

The object `createReminders` returns also [asks for the permission](skills/byarcadia-app-reminders/references/permission.md),
[schedules dated reminders](skills/byarcadia-app-reminders/references/dated-reminders.md) and
[warns of a trial's end](skills/byarcadia-app-reminders/references/trial-notice.md).

## Errors

The Package shows nothing.

- `createReminders` throws on an empty `idPrefix`.
- A call that rejects, such as a native failure, rejects to its caller, and the next call still
  runs. The app reports it, and `onError` never hears it a second time.
- `onError(cause, { operation })` reports what no caller awaits, with the shape of
  `error-reporting`'s `captureException`, so an app passes one to the other:

  ```ts
  createReminders({ /* … */ onError: captureException });
  createNotificationTap({ /* … */ onError: captureException });
  ```

  | `operation`        | when                                                                                |
  | ------------------ | ----------------------------------------------------------------------------------- |
  | `"readPermission"` | the read of `useReminderPermission` on mount or on a return to the foreground fails |
  | `"tap"`            | the app's `onTap` throws; the tap still opens `href`                                |

  A failed permission read is the platform's answer, not the app's bug: without `onError`, it is
  dropped. A throw from `onTap` without `onError`, and a throw from `onError` itself, is rethrown on
  a later task, so React Native's global handler receives it. The handler treats a rethrow as
  fatal, and in a release build it ends the app once Sentry has sent the event, so pass `onError`
  in production.

## Testing

The Package ships no `./testing` entry: a test passes a fake of expo-notifications as the
`notifications` module. [Testing](skills/byarcadia-app-reminders/references/testing.md) lists what it holds.

## Agent skill

The Package ships its Package skill for the Consumer App's coding agent,
`skills/byarcadia-app-reminders/`, beside `CHANGELOG.md`. It covers the setup in an Expo Router
app, the permission flow and the migration between versions, for the version installed. Link it
into the app's `.agents/skills/` and `.claude/skills/` once:

```bash
pnpm dlx skills@1.10.0 sync -a claude-code -y
```

The link points into `node_modules`, so each later install of the Package brings its own skill.

## Source

The code comes from Grateful Me at
`7093192f`:
`src/modules/reminders/utils/permission.ts`, `schedule.ts`, `launch.ts`, `reminder.ts`,
`storage.ts` and `hooks/use-reminder-permission.ts`; the trial notice and the tap from
`2776e74`:
`utils/trial-notice.ts` and `hooks/use-notification-tap.ts`. Grateful Me keeps its own copy.

The dated window is written here for the golden hour reminder of Daylight Arc, the Source App
([#370](https://github.com/byarcadia-app/foundation/issues/370),
[ADR 0013](../../docs/adr/0013-daylight-arc-is-the-source-app.md)). It extends the reminders layer
so that a Consumer App never writes to expo-notifications beside the Package's queue and id space.

## License

MIT
