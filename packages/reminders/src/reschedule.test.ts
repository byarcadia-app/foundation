import { describe, expect, it } from "vite-plus/test";

import type { ReminderSetting } from "#src/index.ts";
import { createAppReminders, createMemoryStorage } from "#test/app-reminders.ts";
import { createFakeNotifications, GRANTED, UNDECIDED } from "#test/fake-notifications.ts";

const weeklyOnMonday: ReminderSetting = {
  cadence: "weekly",
  time: { hour: 20, minute: 0 },
  day: "monday",
};

describe("rescheduleStoredReminder", () => {
  it("puts the stored rhythm back where iOS dropped it", async () => {
    const { rescheduleStoredReminder, notifications } = createAppReminders({
      notifications: createFakeNotifications(GRANTED),
      storage: createMemoryStorage(weeklyOnMonday),
    });

    await rescheduleStoredReminder();

    expect(notifications.scheduled).toEqual([
      {
        identifier: "reminder:0",
        content: { body: "Time to write" },
        trigger: { type: "weekly", weekday: 2, hour: 20, minute: 0 },
      },
    ]);
  });

  it("reads the permission and never shows iOS's dialog", async () => {
    const { rescheduleStoredReminder, notifications, storage } = createAppReminders({
      notifications: createFakeNotifications(UNDECIDED),
      storage: createMemoryStorage(weeklyOnMonday),
    });

    await rescheduleStoredReminder();

    expect(notifications.dialogs).toBe(0);
    expect(notifications.scheduled).toEqual([]);
    expect(storage.stored).toEqual(weeklyOnMonday);
  });

  it("leaves the app's notifications alone with no stored rhythm", async () => {
    const { rescheduleStoredReminder, notifications } = createAppReminders();
    const other = {
      identifier: "reminder:0",
      content: { body: "Scheduled before the store was wiped" },
      trigger: { type: "daily", hour: 9, minute: 0 },
    } as const;
    await notifications.scheduleNotificationAsync(other);

    await rescheduleStoredReminder();

    expect(notifications.scheduled).toEqual([other]);
  });
});
