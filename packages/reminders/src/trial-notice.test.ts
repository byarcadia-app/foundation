import { afterEach, beforeEach, describe, expect, expectTypeOf, it, vi } from "vite-plus/test";

import { createAppReminders, createMemoryStorage, REMINDER_PREFIX } from "#test/app-reminders.ts";
import { createAppTrialReminders, TRIAL_HREF, TRIAL_ID } from "#test/app-trial-notice.ts";
import type { ExpoNotifications } from "#test/expo-notifications.ts";
import { createFakeNotifications, GRANTED } from "#test/fake-notifications.ts";

import { createReminders } from "./index.ts";
import type { Reminders } from "./index.ts";

const content = { body: "Your trial ends tomorrow" };

/** Local wall-clock time, so the night rule reads the same in any zone. */
const at = (day: number, hour: number, minute = 0) => new Date(2030, 2, day, hour, minute);

/** What an app writes at its root, over expo-notifications' own declarations. */
function createExpoReminders(notifications: ExpoNotifications) {
  return createReminders({
    notifications,
    idPrefix: REMINDER_PREFIX,
    content: () => ({ body: "Time to write" }),
    storage: createMemoryStorage(),
    trialNotice: { href: TRIAL_HREF },
  });
}

/** The same root, with content the SDK does not take. */
function applyMistypedNotice(notifications: ExpoNotifications) {
  const { applyTrialNotice } = createExpoReminders(notifications);
  // @ts-expect-error: the SDK's content has no `text`.
  return applyTrialNotice({ trialEndsAt: null, isPermissionGranted: true, content: { text: "" } });
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2030, 0, 1, 12));
});

afterEach(() => {
  vi.useRealTimers();
});

/** What the one notice is scheduled for, or `null` while none is scheduled. */
function noticeDate(notifications: ReturnType<typeof createAppTrialReminders>["notifications"]) {
  const [request, ...rest] = notifications.scheduled;
  expect(rest).toEqual([]);
  if (!request) {
    return null;
  }
  expect(request.trigger).toMatchObject({ type: "date" });
  return "date" in request.trigger ? request.trigger.date : null;
}

describe("applyTrialNotice", () => {
  it("schedules one notice a day before the trial ends, under its own id and with the href", async () => {
    const { applyTrialNotice, notifications } = createAppTrialReminders();

    await applyTrialNotice({ trialEndsAt: at(10, 14, 30), isPermissionGranted: true, content });

    expect(notifications.scheduled).toEqual([
      {
        identifier: TRIAL_ID,
        content: { body: "Your trial ends tomorrow", data: { url: TRIAL_HREF } },
        trigger: { type: "date", date: at(9, 14, 30) },
      },
    ]);
  });

  it("names the notice <idPrefix>trial-end", () => {
    expect(TRIAL_ID).toBe("reminder:trial-end");
  });

  it("keeps the data the content already carries, and sets the href over its url", async () => {
    const { applyTrialNotice, notifications } = createAppTrialReminders();

    await applyTrialNotice({
      trialEndsAt: at(10, 14),
      isPermissionGranted: true,
      content: { body: "Soon", data: { plan: "annual", url: "/elsewhere" } },
    });

    expect(notifications.scheduled[0]?.content).toEqual({
      body: "Soon",
      data: { plan: "annual", url: TRIAL_HREF },
    });
  });

  it("takes the trial's end as an ISO string, as a store reports it", async () => {
    const { applyTrialNotice, notifications } = createAppTrialReminders();

    await applyTrialNotice({
      trialEndsAt: at(10, 14).toISOString(),
      isPermissionGranted: true,
      content,
    });

    expect(noticeDate(notifications)).toEqual(at(9, 14));
  });

  it.each([
    ["an afternoon stays", at(10, 15), at(9, 15)],
    ["08:00 stays: the night ends there", at(10, 8), at(9, 8)],
    ["21:59 stays: the night starts at 22:00", at(10, 21, 59), at(9, 21, 59)],
    ["22:00 moves to 20:00 the evening before the notice", at(10, 22), at(9, 20)],
    ["23:30 moves to 20:00 the evening before the notice", at(10, 23, 30), at(9, 20)],
    ["07:59 moves back to 20:00 two evenings before the end", at(10, 7, 59), at(8, 20)],
    ["03:00 moves back to 20:00 two evenings before the end", at(10, 3), at(8, 20)],
  ])("%s", async (_, trialEndsAt, expected) => {
    const { applyTrialNotice, notifications } = createAppTrialReminders();

    await applyTrialNotice({ trialEndsAt, isPermissionGranted: true, content });

    expect(noticeDate(notifications)).toEqual(expected);
  });

  it("schedules nothing once the notice's time has passed, and cancels the one before", async () => {
    const { applyTrialNotice, notifications } = createAppTrialReminders();
    await applyTrialNotice({ trialEndsAt: at(10, 14), isPermissionGranted: true, content });

    vi.setSystemTime(at(9, 15));
    await applyTrialNotice({ trialEndsAt: at(10, 14), isPermissionGranted: true, content });

    expect(notifications.scheduled).toEqual([]);
  });

  it.each([
    ["no trial", null, true],
    ["no permission", at(10, 14), false],
    ["a date that is not one", "not a date", true],
  ])("schedules nothing for %s, and cancels the notice before", async (_, trialEndsAt, granted) => {
    const { applyTrialNotice, notifications } = createAppTrialReminders();
    await applyTrialNotice({ trialEndsAt: at(10, 14), isPermissionGranted: true, content });

    await applyTrialNotice({ trialEndsAt, isPermissionGranted: granted, content });

    expect(notifications.scheduled).toEqual([]);
  });

  it("leaves a call after the first with the one notice of the newest end", async () => {
    const { applyTrialNotice, notifications } = createAppTrialReminders();
    await applyTrialNotice({ trialEndsAt: at(10, 14), isPermissionGranted: true, content });

    await applyTrialNotice({ trialEndsAt: at(20, 16), isPermissionGranted: true, content });

    expect(noticeDate(notifications)).toEqual(at(19, 16));
  });

  it("lets a newer call cancel the notice an older call that overlaps it was about to schedule", async () => {
    const { applyTrialNotice, notifications } = createAppTrialReminders();

    const older = applyTrialNotice({
      trialEndsAt: at(10, 14),
      isPermissionGranted: true,
      content,
    });
    const newer = applyTrialNotice({ trialEndsAt: null, isPermissionGranted: true, content });
    await Promise.all([older, newer]);

    expect(notifications.scheduled).toEqual([]);
  });

  it("leaves the newest of two overlapping calls scheduled", async () => {
    const { applyTrialNotice, notifications } = createAppTrialReminders();

    const older = applyTrialNotice({
      trialEndsAt: at(10, 14),
      isPermissionGranted: true,
      content,
    });
    const newer = applyTrialNotice({
      trialEndsAt: at(20, 16),
      isPermissionGranted: true,
      content,
    });
    await Promise.all([older, newer]);

    expect(noticeDate(notifications)).toEqual(at(19, 16));
  });

  it("rejects to the caller of a failed call, and runs the next one", async () => {
    const notifications = createFakeNotifications(GRANTED);
    const { applyTrialNotice } = createAppTrialReminders({ notifications });
    const failure = new Error("native failure");
    const schedule = notifications.scheduleNotificationAsync;
    notifications.scheduleNotificationAsync = () => Promise.reject(failure);

    await expect(
      applyTrialNotice({ trialEndsAt: at(10, 14), isPermissionGranted: true, content }),
    ).rejects.toBe(failure);

    notifications.scheduleNotificationAsync = schedule;
    await applyTrialNotice({ trialEndsAt: at(10, 14), isPermissionGranted: true, content });
    expect(noticeDate(notifications)).toEqual(at(9, 14));
  });
});

describe("the id space", () => {
  it("keeps the notice scheduled when a new rhythm applies", async () => {
    const { applyReminder, applyTrialNotice, notifications } = createAppTrialReminders();
    await applyReminder({ cadence: "daily", time: { hour: 20, minute: 0 } }, true);
    await applyTrialNotice({ trialEndsAt: at(10, 14), isPermissionGranted: true, content });

    await applyReminder({ cadence: "weekly", time: { hour: 9, minute: 0 }, day: "friday" }, true);

    expect(notifications.scheduled.map(({ identifier }) => identifier)).toEqual([
      TRIAL_ID,
      `${REMINDER_PREFIX}rhythm-0`,
    ]);
  });

  it("keeps the notice scheduled when the rhythm is cleared", async () => {
    const { applyReminder, applyTrialNotice, notifications } = createAppTrialReminders();
    await applyTrialNotice({ trialEndsAt: at(10, 14), isPermissionGranted: true, content });
    await applyReminder({ cadence: "daily", time: { hour: 20, minute: 0 } }, true);

    await applyReminder(null, true);

    expect(notifications.scheduled.map(({ identifier }) => identifier)).toEqual([TRIAL_ID]);
  });

  it("never lets the notice's cancel reach a reminder", async () => {
    const { applyReminder, applyTrialNotice, notifications } = createAppTrialReminders();
    await applyReminder({ cadence: "daily", time: { hour: 20, minute: 0 } }, true);

    await applyTrialNotice({ trialEndsAt: at(10, 14), isPermissionGranted: true, content });
    await applyTrialNotice({ trialEndsAt: null, isPermissionGranted: true, content });

    expect(notifications.scheduled.map(({ identifier }) => identifier)).toEqual([
      `${REMINDER_PREFIX}rhythm-0`,
    ]);
  });
});

describe("the one queue", () => {
  it("runs a notice, a rhythm and a notice with no trial in the order they were called", async () => {
    const notifications = createFakeNotifications(GRANTED);
    const calls: string[] = [];
    const cancel = notifications.cancelScheduledNotificationAsync;
    const schedule = notifications.scheduleNotificationAsync;
    notifications.cancelScheduledNotificationAsync = async (identifier) => {
      calls.push(`cancel ${identifier}`);
      return cancel(identifier);
    };
    notifications.scheduleNotificationAsync = async (request) => {
      calls.push(`schedule ${request.identifier}`);
      return schedule(request);
    };
    const { applyReminder, applyTrialNotice } = createAppTrialReminders({ notifications });

    await Promise.all([
      applyTrialNotice({ trialEndsAt: at(10, 14), isPermissionGranted: true, content }),
      applyReminder({ cadence: "daily", time: { hour: 20, minute: 0 } }, true),
      applyTrialNotice({ trialEndsAt: null, isPermissionGranted: true, content }),
    ]);

    expect(calls).toEqual([
      `cancel ${TRIAL_ID}`,
      `schedule ${TRIAL_ID}`,
      `schedule ${REMINDER_PREFIX}rhythm-0`,
      `cancel ${TRIAL_ID}`,
    ]);
  });

  it("holds the steps after one whose call never settles", async () => {
    const notifications = createFakeNotifications(GRANTED);
    notifications.cancelScheduledNotificationAsync = () => new Promise(() => undefined);
    const { applyReminder, applyTrialNotice } = createAppTrialReminders({ notifications });
    const settled = vi.fn();

    void applyTrialNotice({ trialEndsAt: null, isPermissionGranted: true, content });
    void applyReminder(null, true).then(settled);
    await new Promise((resolve) => setTimeout(resolve, 10));

    expect(settled).not.toHaveBeenCalled();
  });
});

describe("createReminders with a trial notice", () => {
  it("still refuses an empty id prefix", () => {
    expect(() =>
      createReminders({
        notifications: createFakeNotifications(GRANTED),
        idPrefix: "",
        content: () => ({ body: "Time to write" }),
        storage: createMemoryStorage(),
        trialNotice: { href: TRIAL_HREF },
      }),
    ).toThrow("idPrefix");
  });

  it("takes expo-notifications' module whole, and types the content as the SDK does", () => {
    expectTypeOf(createExpoReminders).parameter(0).toEqualTypeOf<ExpoNotifications>();
    expectTypeOf(applyMistypedNotice).returns.toEqualTypeOf<Promise<void>>();
  });

  it("offers no applyTrialNotice without trialNotice", () => {
    const reminders = createAppReminders();

    expectTypeOf(reminders).toExtend<Reminders>();
    expectTypeOf(reminders).not.toHaveProperty("applyTrialNotice");
    expect("applyTrialNotice" in reminders).toBe(false);
  });

  it("offers applyTrialNotice with trialNotice", () => {
    const reminders = createAppTrialReminders();

    expectTypeOf(reminders).toHaveProperty("applyTrialNotice");
  });
});
