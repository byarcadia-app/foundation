import { afterEach, beforeEach, describe, expect, expectTypeOf, it, vi } from "vite-plus/test";

import { createTrialNotice } from "#src/index.ts";
import { createAppReminders, REMINDER_PREFIX } from "#test/app-reminders.ts";
import { createAppTrialNotice, TRIAL_HREF, TRIAL_PREFIX } from "#test/app-trial-notice.ts";
import type { ExpoNotifications } from "#test/expo-notifications.ts";
import { createFakeNotifications, GRANTED } from "#test/fake-notifications.ts";

const content = { body: "Your trial ends tomorrow" };

/** Local wall-clock time, so the night rule reads the same in any zone. */
const at = (day: number, hour: number, minute = 0) => new Date(2030, 2, day, hour, minute);

/** What an app writes at its root, over expo-notifications' own declarations. */
function createExpoTrialNotice(notifications: ExpoNotifications) {
  return createTrialNotice({
    notifications,
    idPrefix: TRIAL_PREFIX,
    reminderIdPrefix: REMINDER_PREFIX,
    href: TRIAL_HREF,
  });
}

/** The same root, with content the SDK does not take. */
function applyMistypedNotice(notifications: ExpoNotifications) {
  const { applyTrialNotice } = createExpoTrialNotice(notifications);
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
function noticeDate(notifications: ReturnType<typeof createAppTrialNotice>["notifications"]) {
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
    const { applyTrialNotice, notifications } = createAppTrialNotice();

    await applyTrialNotice({ trialEndsAt: at(10, 14, 30), isPermissionGranted: true, content });

    expect(notifications.scheduled).toEqual([
      {
        identifier: `${TRIAL_PREFIX}end`,
        content: { body: "Your trial ends tomorrow", data: { url: TRIAL_HREF } },
        trigger: { type: "date", date: at(9, 14, 30) },
      },
    ]);
  });

  it("keeps the data the content already carries, and sets the href over its url", async () => {
    const { applyTrialNotice, notifications } = createAppTrialNotice();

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
    const { applyTrialNotice, notifications } = createAppTrialNotice();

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
    const { applyTrialNotice, notifications } = createAppTrialNotice();

    await applyTrialNotice({ trialEndsAt, isPermissionGranted: true, content });

    expect(noticeDate(notifications)).toEqual(expected);
  });

  it("schedules nothing once the notice's time has passed, and cancels the one before", async () => {
    const { applyTrialNotice, notifications } = createAppTrialNotice();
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
    const { applyTrialNotice, notifications } = createAppTrialNotice();
    await applyTrialNotice({ trialEndsAt: at(10, 14), isPermissionGranted: true, content });

    await applyTrialNotice({ trialEndsAt, isPermissionGranted: granted, content });

    expect(notifications.scheduled).toEqual([]);
  });

  it("leaves a call after the first with the one notice of the newest end", async () => {
    const { applyTrialNotice, notifications } = createAppTrialNotice();
    await applyTrialNotice({ trialEndsAt: at(10, 14), isPermissionGranted: true, content });

    await applyTrialNotice({ trialEndsAt: at(20, 16), isPermissionGranted: true, content });

    expect(noticeDate(notifications)).toEqual(at(19, 16));
  });

  it("lets a newer call cancel the notice an older call that overlaps it was about to schedule", async () => {
    const { applyTrialNotice, notifications } = createAppTrialNotice();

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
    const { applyTrialNotice, notifications } = createAppTrialNotice();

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
    const { applyTrialNotice } = createAppTrialNotice({ notifications });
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

describe("the trial notice's id", () => {
  it("is never reached by the reminders' cancel", async () => {
    const notifications = createFakeNotifications(GRANTED);
    const { applyReminder } = createAppReminders({ notifications });
    const { applyTrialNotice } = createAppTrialNotice({ notifications });
    await applyTrialNotice({ trialEndsAt: at(10, 14), isPermissionGranted: true, content });

    await applyReminder({ cadence: "weekly", time: { hour: 20, minute: 0 }, day: "monday" }, true);
    await applyReminder(null, true);

    expect(notifications.scheduled.map(({ identifier }) => identifier)).toEqual([
      `${TRIAL_PREFIX}end`,
    ]);
  });

  it("never cancels a reminder", async () => {
    const notifications = createFakeNotifications(GRANTED);
    const { applyReminder } = createAppReminders({ notifications });
    const { applyTrialNotice } = createAppTrialNotice({ notifications });
    await applyReminder({ cadence: "daily", time: { hour: 20, minute: 0 } }, true);

    await applyTrialNotice({ trialEndsAt: at(10, 14), isPermissionGranted: true, content });
    await applyTrialNotice({ trialEndsAt: null, isPermissionGranted: true, content });

    expect(notifications.scheduled.map(({ identifier }) => identifier)).toEqual([
      `${REMINDER_PREFIX}0`,
    ]);
  });
});

describe("createTrialNotice", () => {
  it("refuses an empty id prefix", () => {
    expect(() =>
      createTrialNotice({
        notifications: createFakeNotifications(GRANTED),
        idPrefix: "",
        reminderIdPrefix: REMINDER_PREFIX,
        href: TRIAL_HREF,
      }),
    ).toThrow("idPrefix");
  });

  it.each([
    ["the same prefix", "reminder:"],
    ["a prefix that starts with the reminders'", "reminder:trial:"],
    ["a prefix whose notice id starts with the reminders'", "reminder:e"],
  ])("refuses %s, which would let the reminders' cancel reach the notice", (_, idPrefix) => {
    expect(() =>
      createTrialNotice({
        notifications: createFakeNotifications(GRANTED),
        idPrefix,
        reminderIdPrefix: REMINDER_PREFIX,
        href: TRIAL_HREF,
      }),
    ).toThrow("reminderIdPrefix");
  });

  it("takes expo-notifications' module whole, and types the content as the SDK does", () => {
    expectTypeOf(createExpoTrialNotice).parameter(0).toEqualTypeOf<ExpoNotifications>();
    expectTypeOf(applyMistypedNotice).returns.toEqualTypeOf<Promise<void>>();
  });
});
