---
name: byarcadia-app-reminders
description: "@byarcadia-app/reminders: local reminders on the app's own expo-notifications: a stored rhythm, dated reminders, a trial-end notice and a notification tap. Use when the app adds a daily or weekly reminder, a reminder whose time or text changes each day, a reminder setting or onboarding step, a notification permission prompt or a Settings notice, a trial-end notice, or a screen a notification opens; when a reminder goes missing after a reinstall or a grant in Settings; or when it bumps @byarcadia-app/reminders to a version with breaking changes."
---

# @byarcadia-app/reminders

This skill ships inside the Package, so it describes the version installed in
`node_modules/@byarcadia-app/reminders`. Its Install, Peers, Setup and Errors sections are copied
from that version's README.

## When to reach for it

- The app reminds the person at a time they pick: every day, on days they pick, or once a week.
- The reminder survives a restart, a reinstall and a restore, and comes back once the person grants
  the permission in Settings.
- The permission dialog shows on a tap only, and a refusal leads to Settings rather than a dialog
  iOS will not show.
- The reminder's time or text changes from day to day, such as one before each day's golden hour:
  the app computes the next days and states the whole window (`applyDatedReminders`).
- The app sells a free trial and warns the person a day before it ends (`trialNotice`).
- A tap on a notification opens one screen the app allows, once and behind the first-run gate
  (`createNotificationTap`).

Call expo-notifications directly for anything else: push notifications, categories and actions,
and the badge. Give each notification the app schedules itself an identifier outside `idPrefix`, so
the Package's cancels never reach it.

## Set it up in an Expo Router app

Take these steps in order; the Setup section below holds the code they put in the app.

The paths below follow the layered `src/` of
[ADR 0012](https://github.com/byarcadia-app/foundation/blob/main/docs/adr/0012-consumer-apps-lay-out-src-in-layers.md).
An app with a layout of its own keeps it: put each file where the app keeps that kind of file, and
never move one the app has.

1. Read the app first:
   - the root layout, `src/app/_layout.tsx` or `app/_layout.tsx`, and what it runs at module scope;
   - `package.json`, for `expo-notifications`, `@byarcadia-app/storage` and `zod`;
   - the notifications the app already schedules, and the prefixes of their identifiers;
   - the i18n setup, for the reminder's copy.
2. Install with pnpm, as the Install section below shows: `pnpm expo install` picks the
   expo-notifications of the app's Expo SDK. It is a native module, so the development build needs
   a rebuild before it runs.
3. Store the rhythm. With `@byarcadia-app/storage`, add an entry whose schema is
   `z.nullable(reminderSettingSchema)` and whose default is `null`; without it, `storage` is any
   `read` and `write` pair over a value the app parses with `reminderSettingSchema`.
4. Create the reminders once, in `src/modules/reminders/reminders.ts`, and export what the screens
   call from the module's `index.ts`. Pass `onError: captureException`, and with
   `@byarcadia-app/error-reporting` add the Package's `"readPermission"` and `"tap"` to the app's
   list of operations.
5. Set the notification handler and call `rescheduleStoredReminder()` at module scope in the root
   layout, and report its rejection.
6. Ask the owner for the reminder's copy and whether any weekday says something else. `content`
   returns it, from the app's i18n strings. A notification reminds and informs: an offer, a price cut
   or a new feature stays inside the app. Apple bars advertising in local notifications too, unless
   the person opted in to it
   ([Attachment 1, 2.2](https://developer.apple.com/support/terms/apple-developer-program-license-agreement/)).
7. Wire the screens as [Build the permission flow](references/permission.md#build-the-permission-flow) says.
8. Run the app's type check, then the app on a device: a weekly reminder a minute ahead fires.

An app whose only reminder is a dated window, such as a golden hour reminder, has no rhythm: it
skips steps 3 and 6, passes no `content` and no `storage`, and sets only the handler in step 5. Its
screens call `applyDatedReminders` on every launch and every change, as `references/dated-reminders.md`
shows, and the check in step 8 is a dated reminder a minute ahead.

<!-- README.md#install -->

## Install

```bash
pnpm add @byarcadia-app/reminders zod
pnpm expo install expo-notifications
```

<!-- /README.md#install -->

<!-- README.md#peers -->

## Peers

| peer dependency | version |
| --------------- | ------- |
| `react`         | ^19.0.0 |
| `react-native`  | >= 0.88 |
| `zod`           | ^4.0.0  |

<!-- /README.md#peers -->

<!-- README.md#setup -->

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

<!-- /README.md#setup -->

## References

- [`references/rhythm.md`](references/rhythm.md): open it when the app creates its reminders, schedules a rhythm or builds a screen that edits one.
- [`references/permission.md`](references/permission.md): open it when the app asks for or shows the notification permission, or a grant in Settings schedules nothing.
- [`references/dated-reminders.md`](references/dated-reminders.md): open it when a reminder's time or text changes each day, the queue of ids needs a rule, or the app has no rhythm.
- [`references/trial-notice.md`](references/trial-notice.md): open it when the app adds a trial-end notice.
- [`references/notification-tap.md`](references/notification-tap.md): open it when a tap on a notification opens a screen.
- [`references/testing.md`](references/testing.md): open it when the app tests code that uses the reminders.

## Migrate between versions

The changelog is the migration guide, and it ships in the Package:
`node_modules/@byarcadia-app/reminders/CHANGELOG.md`.

1. Note the version the app has, from its `package.json` and lockfile.
2. Install the target version: `pnpm add @byarcadia-app/reminders@<version>`. While the Package is
   0.x, each minor may break, and a caret range stays within one minor.
3. Read every changelog entry above the version the app had. Each one that opens with
   **Breaking:** shows its change as a diff, before and after: apply each one to the app.
4. An export marked `@deprecated` names its replacement in its doc comment, and goes away in a
   later minor. Replace each use; `typescript/no-deprecated` in the app's lint lists them.
5. A change to `reminderSettingSchema` names how a rhythm stored by the older version reads. Check
   the app's stored entry against it.
6. Run the app's type check and tests, then the app.

The export docs sit in the Topic files, not in the README: what a link or a note places there,
under an export's name, is in the Topic file above that covers it, or in Setup or Errors.
