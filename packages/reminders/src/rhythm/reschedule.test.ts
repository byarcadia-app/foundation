import { describe, expect, it, vi } from "vite-plus/test";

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
        identifier: "reminder:rhythm-0",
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
      identifier: "reminder:rhythm-0",
      content: { body: "Scheduled before the store was wiped" },
      trigger: { type: "daily", hour: 9, minute: 0 },
    } as const;
    await notifications.scheduleNotificationAsync(other);

    await rescheduleStoredReminder();

    expect(notifications.scheduled).toEqual([other]);
  });

  it("keeps 'not now' the person chose while the launch waits on the permission", async () => {
    const notifications = createFakeNotifications(GRANTED);
    const readPermission = notifications.getPermissionsAsync;
    // iOS answers on a later task, after the person's tap.
    notifications.getPermissionsAsync = async () => {
      await new Promise((resolve) => setTimeout(resolve, 5));
      return readPermission();
    };
    const notNow: ReminderSetting = { cadence: "notNow", time: { hour: 20, minute: 0 } };
    const { rescheduleStoredReminder, applyReminder, storage } = createAppReminders({
      notifications,
      storage: createMemoryStorage(weeklyOnMonday),
    });

    const launch = rescheduleStoredReminder();
    // The person turns reminders off while iOS has not answered the launch yet.
    const change = applyReminder(notNow, true);
    await Promise.all([launch, change]);

    expect(storage.stored).toEqual(notNow);
    expect(notifications.scheduled).toEqual([]);
  });

  it("leaves the rhythm applied in the same tick", async () => {
    const chosen: ReminderSetting = { cadence: "daily", time: { hour: 8, minute: 30 } };
    const { rescheduleStoredReminder, applyReminder, storage, notifications } = createAppReminders({
      storage: createMemoryStorage(weeklyOnMonday),
    });

    await Promise.all([applyReminder(chosen, true), rescheduleStoredReminder()]);

    expect(storage.stored).toEqual(chosen);
    expect(notifications.scheduled.map(({ trigger }) => trigger)).toEqual([
      { type: "daily", hour: 8, minute: 30 },
    ]);
  });

  it("rejects to the caller when the permission read fails, and not to onError", async () => {
    const notifications = createFakeNotifications(GRANTED);
    vi.spyOn(notifications, "getPermissionsAsync").mockRejectedValueOnce(new Error("native"));
    const onError = vi.fn();
    const { rescheduleStoredReminder } = createAppReminders({
      notifications,
      storage: createMemoryStorage(weeklyOnMonday),
      onError,
    });

    await expect(rescheduleStoredReminder()).rejects.toThrow("native");
    expect(onError).not.toHaveBeenCalled();
  });
});
