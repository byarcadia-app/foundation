import { describe, expect, expectTypeOf, it } from "vite-plus/test";

import { createMemoryStorage } from "#test/app-reminders.ts";
import type { ExpoNotifications, NotificationContentInput } from "#test/expo-notifications.ts";
import { createFakeNotifications, GRANTED } from "#test/fake-notifications.ts";

import { createReminders } from "./index.ts";
import type {
  DatedOnlyReminders,
  DatedOnlyRemindersWithTrialNotice,
  Reminders,
  RemindersOnError,
} from "./index.ts";

/** What an app writes at its root, over expo-notifications' own declarations. */
function createExpoReminders(notifications: ExpoNotifications): Reminders {
  return createReminders({
    notifications,
    idPrefix: "reminder:",
    content: () => ({ body: "Time to write", sound: "default" }),
    storage: createMemoryStorage(),
  });
}

/** The same root, with content the SDK does not take. */
function createMistypedReminders(notifications: ExpoNotifications): Reminders {
  return createReminders({
    notifications,
    idPrefix: "reminder:",
    // @ts-expect-error: the SDK's content has no `text`.
    content: () => ({ text: "Time to write" }),
    storage: createMemoryStorage(),
  });
}

/** The root of an app with only the dated window, such as a golden hour reminder. */
function createExpoDatedOnlyReminders(notifications: ExpoNotifications, onError: RemindersOnError) {
  return createReminders({ notifications, idPrefix: "reminder:", onError });
}

/** The same root with a trial notice. */
function createExpoDatedOnlyTrialReminders(notifications: ExpoNotifications) {
  return createReminders({
    notifications,
    idPrefix: "reminder:",
    trialNotice: { href: "/(app)/(tabs)/settings" },
  });
}

/** A rhythm needs both: `content` without a `storage` to keep the rhythm in states half of one. */
function createHalfRhythm(notifications: ExpoNotifications) {
  // @ts-expect-error: `content` needs `storage`.
  return createReminders({ notifications, idPrefix: "reminder:", content: () => ({ body: "" }) });
}

/** The other half: a `storage` with no `content` to show. */
function createRhythmWithoutContent(notifications: ExpoNotifications) {
  // @ts-expect-error: `storage` needs `content`.
  return createReminders({ notifications, idPrefix: "reminder:", storage: createMemoryStorage() });
}

describe("createReminders", () => {
  it("refuses an empty id prefix, which would name every notification the app schedules", () => {
    expect(() =>
      createReminders({
        notifications: createFakeNotifications(GRANTED),
        idPrefix: "",
        content: () => ({ body: "Time to write" }),
        storage: createMemoryStorage(),
      }),
    ).toThrow("idPrefix");
  });

  it("takes expo-notifications' module whole, and types the content as the SDK does", () => {
    expectTypeOf(createExpoReminders).parameter(0).toEqualTypeOf<ExpoNotifications>();
    expectTypeOf(createMistypedReminders).returns.toEqualTypeOf<Reminders>();
  });
});

describe("createReminders with no rhythm", () => {
  it("needs no content and no storage, and returns no rhythm's writers in its type", () => {
    expectTypeOf(createExpoDatedOnlyReminders).returns.toEqualTypeOf<
      DatedOnlyReminders<NotificationContentInput>
    >();
    expectTypeOf(createExpoDatedOnlyTrialReminders).returns.toEqualTypeOf<
      DatedOnlyRemindersWithTrialNotice<NotificationContentInput>
    >();
    expectTypeOf<ReturnType<typeof createExpoDatedOnlyReminders>>().not.toHaveProperty(
      "applyReminder",
    );
    expectTypeOf<ReturnType<typeof createExpoDatedOnlyReminders>>().not.toHaveProperty(
      "rescheduleStoredReminder",
    );
  });

  it("refuses half a rhythm: content without storage, or storage without content", () => {
    // The check is each helper's `@ts-expect-error`, which fails the type check once the call compiles.
    expectTypeOf(createHalfRhythm).parameter(0).toEqualTypeOf<ExpoNotifications>();
    expectTypeOf(createRhythmWithoutContent).parameter(0).toEqualTypeOf<ExpoNotifications>();
  });

  it("returns no rhythm's writers, and schedules the dated window", async () => {
    const notifications = createFakeNotifications(GRANTED);
    const reminders = createReminders({ notifications, idPrefix: "reminder:" });
    const date = new Date(Date.now() + 60 * 60 * 1000);

    const scheduled = await reminders.applyDatedReminders(
      [{ date, content: { body: "Golden hour" } }],
      true,
    );

    expect(reminders).not.toHaveProperty("applyReminder");
    expect(reminders).not.toHaveProperty("rescheduleStoredReminder");
    expect(scheduled).toBe(1);
    expect(notifications.scheduled).toEqual([
      {
        identifier: "reminder:dated-0",
        content: { body: "Golden hour" },
        trigger: { type: "date", date },
      },
    ]);
  });

  it("schedules the trial notice with no rhythm", async () => {
    const notifications = createFakeNotifications(GRANTED);
    const { applyTrialNotice } = createReminders({
      notifications,
      idPrefix: "reminder:",
      trialNotice: { href: "/(app)/(tabs)/settings" },
    });

    await applyTrialNotice({
      trialEndsAt: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
      isPermissionGranted: true,
      content: { body: "Your trial ends tomorrow" },
    });

    expect(notifications.scheduled.map(({ identifier }) => identifier)).toEqual([
      "reminder:trial-end",
    ]);
  });
});
