import { createReminders } from "#src/index.ts";
import type { Reminders, ReminderSetting, Weekday } from "#src/index.ts";

import { createFakeNotifications, GRANTED } from "./fake-notifications.ts";
import type { FakeContent, FakeNotifications } from "./fake-notifications.ts";

export const REMINDER_PREFIX = "reminder:";

/** The app's storage of the rhythm, in memory. */
export type MemoryStorage = {
  stored: ReminderSetting | null;
  read: () => ReminderSetting | null;
  write: (setting: ReminderSetting | null) => void;
};

export function createMemoryStorage(stored: ReminderSetting | null = null): MemoryStorage {
  const storage: MemoryStorage = {
    stored,
    read: () => storage.stored,
    write: (setting) => {
      storage.stored = setting;
    },
  };
  return storage;
}

type AppReminders = Reminders & {
  notifications: FakeNotifications;
  storage: MemoryStorage;
};

/** An app's reminders over a fake expo-notifications: one sentence every day, unless it says otherwise. */
export function createAppReminders({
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
  });
  return { ...reminders, notifications, storage };
}
