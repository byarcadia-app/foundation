import { describe, expect, it, vi } from "vite-plus/test";

import type { ReminderSetting } from "#src/index.ts";
import { createAppReminders } from "#test/app-reminders.ts";

const at20 = { hour: 20, minute: 0 };

describe("applyReminder", () => {
  it("schedules a daily rhythm as one daily trigger when every day says the same", async () => {
    const { applyReminder, notifications } = createAppReminders();

    await applyReminder({ cadence: "daily", time: { hour: 7, minute: 30 } }, true);

    expect(notifications.scheduled).toEqual([
      {
        identifier: "reminder:rhythm-0",
        content: { body: "Time to write" },
        trigger: { type: "daily", hour: 7, minute: 30 },
      },
    ]);
  });

  it("reads the content when it schedules, so a rhythm applied again says what the app says now", async () => {
    let body = "Time to write";
    const { applyReminder, notifications } = createAppReminders({ content: () => ({ body }) });
    const setting: ReminderSetting = { cadence: "weekly", time: at20, day: "monday" };
    await applyReminder(setting, true);

    body = "Your next step is waiting";
    await applyReminder(setting, true);

    expect(notifications.scheduled).toEqual([
      weekly("reminder:rhythm-0", 2, "Your next step is waiting"),
    ]);
  });

  it("schedules a daily rhythm as seven weekly triggers when one day says something else", async () => {
    const { applyReminder, notifications } = createAppReminders({
      content: (weekday) => ({
        body: weekday === "sunday" ? "Your weekly review" : "Time to write",
      }),
    });

    await applyReminder({ cadence: "daily", time: at20 }, true);

    expect(notifications.scheduled).toEqual([
      weekly("reminder:rhythm-0", 2, "Time to write"),
      weekly("reminder:rhythm-1", 3, "Time to write"),
      weekly("reminder:rhythm-2", 4, "Time to write"),
      weekly("reminder:rhythm-3", 5, "Time to write"),
      weekly("reminder:rhythm-4", 6, "Time to write"),
      weekly("reminder:rhythm-5", 7, "Time to write"),
      weekly("reminder:rhythm-6", 1, "Your weekly review"),
    ]);
  });

  it("schedules selected days in the week's order, each as iOS numbers it", async () => {
    const { applyReminder, notifications } = createAppReminders();

    await applyReminder({ cadence: "selectedDays", time: at20, days: ["sunday", "monday"] }, true);

    expect(notifications.scheduled).toEqual([
      weekly("reminder:rhythm-0", 2, "Time to write"),
      weekly("reminder:rhythm-1", 1, "Time to write"),
    ]);
  });

  it("schedules a weekly rhythm on its day", async () => {
    const { applyReminder, notifications } = createAppReminders();

    await applyReminder({ cadence: "weekly", time: at20, day: "saturday" }, true);

    expect(notifications.scheduled).toEqual([weekly("reminder:rhythm-0", 7, "Time to write")]);
  });

  it.each([
    ["not now", { cadence: "notNow", time: at20 }],
    ["a weekly rhythm with no day picked", { cadence: "weekly", time: at20, day: null }],
    ["no selected day", { cadence: "selectedDays", time: at20, days: [] }],
  ] satisfies [string, ReminderSetting][])("schedules nothing for %s", async (_, setting) => {
    const { applyReminder, notifications, storage } = createAppReminders();

    await applyReminder(setting, true);

    expect(notifications.scheduled).toEqual([]);
    expect(storage.stored).toEqual(setting);
  });

  it("stores the rhythm the person agreed to", async () => {
    const { applyReminder, storage } = createAppReminders();
    const setting: ReminderSetting = { cadence: "weekly", time: at20, day: "friday" };

    await applyReminder(setting, true);

    expect(storage.stored).toEqual(setting);
  });

  it("stores the rhythm without the permission, and schedules nothing", async () => {
    const { applyReminder, notifications, storage } = createAppReminders();
    const setting: ReminderSetting = { cadence: "daily", time: at20 };

    await applyReminder(setting, false);

    expect(storage.stored).toEqual(setting);
    expect(notifications.scheduled).toEqual([]);
  });

  it("replaces every reminder it scheduled and spares the app's other notifications", async () => {
    const { applyReminder, notifications } = createAppReminders({
      content: (weekday) => ({
        body: weekday === "sunday" ? "Your weekly review" : "Time to write",
      }),
    });
    await applyReminder({ cadence: "daily", time: at20 }, true);
    await notifications.scheduleNotificationAsync(otherNotification);

    await applyReminder({ cadence: "weekly", time: at20, day: "monday" }, true);

    expect(notifications.scheduled).toEqual([
      otherNotification,
      weekly("reminder:rhythm-0", 2, "Time to write"),
    ]);
  });

  it("cancels every reminder without the permission, or with no rhythm, and clears the store", async () => {
    const { applyReminder, notifications, storage } = createAppReminders();
    await applyReminder({ cadence: "daily", time: at20 }, true);
    await notifications.scheduleNotificationAsync(otherNotification);

    await applyReminder({ cadence: "daily", time: at20 }, false);
    expect(notifications.scheduled).toEqual([otherNotification]);

    await applyReminder({ cadence: "daily", time: at20 }, true);
    await applyReminder(null, true);
    expect(notifications.scheduled).toEqual([otherNotification]);
    expect(storage.stored).toBeNull();
  });

  it("stores the rhythm before a schedule that fails", async () => {
    const { applyReminder, notifications, storage } = createAppReminders();
    vi.spyOn(notifications, "scheduleNotificationAsync").mockRejectedValueOnce(
      new Error("The native module failed"),
    );
    const setting: ReminderSetting = { cadence: "daily", time: at20 };

    await expect(applyReminder(setting, true)).rejects.toThrow("The native module failed");

    expect(storage.stored).toEqual(setting);
  });

  it("runs overlapping calls one after another, so the last rhythm is what is scheduled", async () => {
    const { applyReminder, notifications, storage } = createAppReminders({
      content: (weekday) => ({
        body: weekday === "sunday" ? "Your weekly review" : "Time to write",
      }),
    });
    const last: ReminderSetting = { cadence: "weekly", time: at20, day: "monday" };

    await Promise.all([
      applyReminder({ cadence: "daily", time: at20 }, true),
      applyReminder(last, true),
    ]);

    expect(notifications.scheduled).toEqual([weekly("reminder:rhythm-0", 2, "Time to write")]);
    expect(storage.stored).toEqual(last);
  });

  it("runs a call made after one that failed", async () => {
    const { applyReminder, notifications } = createAppReminders();
    vi.spyOn(notifications, "scheduleNotificationAsync").mockRejectedValueOnce(
      new Error("The native module failed"),
    );

    const failed = applyReminder({ cadence: "daily", time: at20 }, true);
    const next = applyReminder({ cadence: "weekly", time: at20, day: "monday" }, true);

    await expect(failed).rejects.toThrow("The native module failed");
    await next;
    expect(notifications.scheduled).toEqual([weekly("reminder:rhythm-0", 2, "Time to write")]);
  });

  it("rejects to the caller and does not reach onError", async () => {
    const onError = vi.fn();
    const { applyReminder, notifications } = createAppReminders({ onError });
    vi.spyOn(notifications, "scheduleNotificationAsync").mockRejectedValueOnce(
      new Error("The native module failed"),
    );

    await expect(applyReminder({ cadence: "daily", time: at20 }, true)).rejects.toThrow(
      "The native module failed",
    );
    expect(onError).not.toHaveBeenCalled();
  });
});

/** Another notification of the app's, under a prefix of its own. */
const otherNotification = {
  identifier: "other:end",
  content: { body: "Another notice" },
  trigger: { type: "daily", hour: 9, minute: 0 },
} as const;

/** A weekly request at 20:00 on iOS's `weekday`, 1 for Sunday to 7 for Saturday. */
function weekly(identifier: string, weekday: number, body: string) {
  return {
    identifier,
    content: { body },
    trigger: { type: "weekly", weekday, hour: 20, minute: 0 },
  };
}
