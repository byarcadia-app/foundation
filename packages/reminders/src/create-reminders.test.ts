import { describe, expect, expectTypeOf, it } from "vite-plus/test";

import { createReminders } from "#src/index.ts";
import type { Reminders } from "#src/index.ts";
import { createMemoryStorage } from "#test/app-reminders.ts";
import type { ExpoNotifications } from "#test/expo-notifications.ts";
import { createFakeNotifications, GRANTED } from "#test/fake-notifications.ts";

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
