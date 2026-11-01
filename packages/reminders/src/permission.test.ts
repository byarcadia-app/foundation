import { describe, expect, it } from "vite-plus/test";

import { createAppReminders } from "#test/app-reminders.ts";
import { createFakeNotifications, DENIED, GRANTED, UNDECIDED } from "#test/fake-notifications.ts";

describe("readReminderPermission", () => {
  it("reads what iOS reports without showing its dialog", async () => {
    const notifications = createFakeNotifications(UNDECIDED);
    const { readReminderPermission, hasReminderPermission } = createAppReminders({
      notifications,
    });

    expect(await readReminderPermission()).toEqual({ granted: false, canAskAgain: true });
    expect(await hasReminderPermission()).toBe(false);
    expect(notifications.dialogs).toBe(0);
  });
});

describe("requestReminderPermission", () => {
  it("shows iOS's dialog while iOS can still ask, and returns the person's answer", async () => {
    const notifications = createFakeNotifications(UNDECIDED);
    notifications.answer = true;
    const { requestReminderPermission, hasReminderPermission } = createAppReminders({
      notifications,
    });

    expect(await requestReminderPermission()).toBe(true);
    expect(notifications.dialogs).toBe(1);
    expect(await hasReminderPermission()).toBe(true);
  });

  it("returns a refusal in the dialog as false", async () => {
    const notifications = createFakeNotifications(UNDECIDED);
    notifications.answer = false;
    const { requestReminderPermission } = createAppReminders({ notifications });

    expect(await requestReminderPermission()).toBe(false);
    expect(notifications.dialogs).toBe(1);
  });

  it("returns true without the dialog once the permission is granted", async () => {
    const notifications = createFakeNotifications(GRANTED);
    const { requestReminderPermission } = createAppReminders({ notifications });

    expect(await requestReminderPermission()).toBe(true);
    expect(notifications.dialogs).toBe(0);
  });

  it("returns false without the dialog once iOS will not show it again", async () => {
    const notifications = createFakeNotifications(DENIED);
    const { requestReminderPermission } = createAppReminders({ notifications });

    expect(await requestReminderPermission()).toBe(false);
    expect(notifications.dialogs).toBe(0);
  });
});
