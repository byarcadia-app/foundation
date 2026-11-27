import { createReminders } from "#src/index.ts";
import type { RemindersWithTrialNotice, Weekday } from "#src/index.ts";

import { createMemoryStorage, REMINDER_PREFIX } from "./app-reminders.ts";
import type { MemoryStorage } from "./app-reminders.ts";
import { createFakeNotifications, GRANTED } from "./fake-notifications.ts";
import type { FakeContent, FakeNotifications } from "./fake-notifications.ts";

export const TRIAL_HREF = "/(app)/(tabs)/settings";
/** The notice's id under `REMINDER_PREFIX`. */
export const TRIAL_ID = `${REMINDER_PREFIX}trial-end`;

type AppReminders = RemindersWithTrialNotice<FakeContent> & {
  notifications: FakeNotifications;
  storage: MemoryStorage;
};

/** An app's reminders with a trial notice over a fake expo-notifications, landing on the settings tab. */
export function createAppTrialReminders({
  notifications = createFakeNotifications(GRANTED),
  storage = createMemoryStorage(),
  content = () => ({ body: "Time to write" }),
}: {
  notifications?: FakeNotifications;
  storage?: MemoryStorage;
  content?: (weekday: Weekday) => FakeContent;
} = {}): AppReminders {
  const reminders = createReminders({
    notifications,
    idPrefix: REMINDER_PREFIX,
    content,
    storage,
    trialNotice: { href: TRIAL_HREF },
  });
  return { ...reminders, notifications, storage };
}
