import { afterEach, beforeEach, describe, expect, expectTypeOf, it, vi } from "vite-plus/test";

import { createAppReminders, createMemoryStorage, REMINDER_PREFIX } from "#test/app-reminders.ts";
import { createAppTrialReminders, TRIAL_ID } from "#test/app-trial-notice.ts";
import type { ExpoNotifications } from "#test/expo-notifications.ts";
import { createFakeNotifications, DENIED, GRANTED } from "#test/fake-notifications.ts";
import type { FakeContent, FakeNotifications } from "#test/fake-notifications.ts";

import { createReminders } from "./index.ts";
import type { DatedReminder } from "./index.ts";

const DATED_PREFIX = `${REMINDER_PREFIX}dated-`;

/** Local wall-clock time on a day of March 2030. */
const at = (day: number, hour: number, minute = 0) => new Date(2030, 2, day, hour, minute);

const golden = (day: number, hour: number, minute = 0): DatedReminder<FakeContent> => ({
  date: at(day, hour, minute),
  content: { body: `Golden hour, day ${day}` },
});

/** One reminder a day, from the 1st of March on. */
const days = (count: number) =>
  Array.from({ length: count }, (_, index) => ({
    date: new Date(2030, 2, 1 + index, 14),
    content: { body: `Day ${index}` },
  }));

const datedIds = (notifications: FakeNotifications) =>
  notifications.scheduled
    .map(({ identifier }) => identifier)
    .filter((identifier) => identifier.startsWith(DATED_PREFIX));

const ids = (notifications: FakeNotifications) =>
  notifications.scheduled.map(({ identifier }) => identifier);

/** Every cancel and schedule the fake receives, in the order it receives them. */
function recordWrites(notifications: FakeNotifications): string[] {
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
  return calls;
}

/** What an app writes at its root, over expo-notifications' own declarations. */
function applyExpoWindow(notifications: ExpoNotifications) {
  const { applyDatedReminders } = createReminders({
    notifications,
    idPrefix: REMINDER_PREFIX,
    content: () => ({ body: "Time to write" }),
    storage: createMemoryStorage(),
  });
  return applyDatedReminders(() => [
    { date: at(2, 14), content: { title: "Golden hour", body: "" } },
  ]);
}

/** The same root, with content the SDK does not take. */
function applyMistypedWindow(notifications: ExpoNotifications) {
  const { applyDatedReminders } = createReminders({
    notifications,
    idPrefix: REMINDER_PREFIX,
    content: () => ({ body: "Time to write" }),
    storage: createMemoryStorage(),
  });
  // @ts-expect-error: the SDK's content has no `text`.
  return applyDatedReminders(() => [{ date: at(2, 14), content: { text: "" } }]);
}

/** The same root, with a compute that awaits. */
function applyAsyncWindow(notifications: ExpoNotifications) {
  const { applyDatedReminders } = createReminders({ notifications, idPrefix: REMINDER_PREFIX });
  // @ts-expect-error: compute returns the window, not a promise of it.
  return applyDatedReminders(async () => [{ date: at(2, 14), content: { body: "" } }]);
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2030, 0, 1, 12));
});

afterEach(() => {
  vi.useRealTimers();
});

describe("applyDatedReminders", () => {
  it("schedules one date trigger per reminder, each with its own date and content, in date order", async () => {
    const { applyDatedReminders, notifications } = createAppReminders();

    const count = await applyDatedReminders(() => [
      golden(3, 15, 10),
      golden(1, 14, 6),
      golden(2, 14, 8),
    ]);

    expect(count).toBe(3);
    expect(notifications.scheduled).toEqual([
      {
        identifier: `${DATED_PREFIX}0`,
        content: { body: "Golden hour, day 1" },
        trigger: { type: "date", date: at(1, 14, 6) },
      },
      {
        identifier: `${DATED_PREFIX}1`,
        content: { body: "Golden hour, day 2" },
        trigger: { type: "date", date: at(2, 14, 8) },
      },
      {
        identifier: `${DATED_PREFIX}2`,
        content: { body: "Golden hour, day 3" },
        trigger: { type: "date", date: at(3, 15, 10) },
      },
    ]);
  });

  it("passes the content as it is, with the data it carries", async () => {
    const { applyDatedReminders, notifications } = createAppReminders();
    const content = { body: "Golden hour", data: { url: "/today" } };

    await applyDatedReminders(() => [{ date: at(1, 14), content }]);

    expect(notifications.scheduled[0]?.content).toEqual(content);
  });

  it("drops a date that has passed, the present moment and a date that is not one", async () => {
    vi.setSystemTime(at(2, 14));
    const { applyDatedReminders, notifications } = createAppReminders();

    const count = await applyDatedReminders(() => [
      golden(1, 14),
      { date: at(2, 14), content: { body: "now" } },
      { date: new Date("not a date"), content: { body: "nothing" } },
      golden(3, 14),
    ]);

    expect(count).toBe(1);
    expect(notifications.scheduled.map(({ content }) => content.body)).toEqual([
      "Golden hour, day 3",
    ]);
  });

  it("rewrites the whole window: a shorter one leaves no reminder of the longer one before", async () => {
    const { applyDatedReminders, notifications } = createAppReminders();
    await applyDatedReminders(() => days(5));

    await applyDatedReminders(() => [golden(20, 9)]);

    expect(notifications.scheduled).toEqual([
      {
        identifier: `${DATED_PREFIX}0`,
        content: { body: "Golden hour, day 20" },
        trigger: { type: "date", date: at(20, 9) },
      },
    ]);
  });

  it.each([
    ["null", null, GRANTED],
    ["an empty list", [], GRANTED],
    ["no permission", [golden(1, 14)], DENIED],
  ])(
    "schedules nothing for %s, cancels the window before and resolves 0",
    async (_, reminders, permission) => {
      const { applyDatedReminders, notifications } = createAppReminders();
      await applyDatedReminders(() => days(3));
      notifications.permission = permission;

      const count = await applyDatedReminders(() => reminders);

      expect(count).toBe(0);
      expect(notifications.scheduled).toEqual([]);
    },
  );
});

describe("the permission", () => {
  it("is read in the call's own turn, so a refusal after the call and before its turn counts", async () => {
    const { applyDatedReminders, applyReminder, notifications } = createAppReminders();
    const seen: boolean[] = [];
    const before = applyReminder({ cadence: "daily", time: { hour: 20, minute: 0 } }, true);

    const window = applyDatedReminders(({ isPermissionGranted }) => {
      seen.push(isPermissionGranted);
      return days(2);
    });
    notifications.permission = DENIED;
    await before;

    expect(await window).toBe(0);
    expect(seen).toEqual([false]);
    expect(datedIds(notifications)).toEqual([]);
  });

  it("reaches compute on a refusal, so the app can store its switch as off", async () => {
    const notifications = createFakeNotifications(DENIED);
    const { applyDatedReminders } = createAppReminders({ notifications });
    let isSwitchOn = true;

    const count = await applyDatedReminders(({ isPermissionGranted }) => {
      if (!isPermissionGranted) {
        isSwitchOn = false;
        return null;
      }
      return days(1);
    });

    expect(count).toBe(0);
    expect(isSwitchOn).toBe(false);
  });
});

describe("the limit of 64", () => {
  it("schedules the 64 soonest and drops the rest from the end", async () => {
    const { applyDatedReminders, notifications } = createAppReminders();

    const count = await applyDatedReminders(() => days(70).reverse());

    expect(count).toBe(64);
    expect(datedIds(notifications)).toHaveLength(64);
    const dates = notifications.scheduled.map(({ trigger }) =>
      "date" in trigger ? trigger.date : null,
    );
    expect(dates.at(-1)).toEqual(new Date(2030, 2, 64, 14));
  });

  it("leaves room for the trial notice", async () => {
    const { applyDatedReminders, applyTrialNotice, notifications } = createAppTrialReminders();
    await applyTrialNotice({
      trialEndsAt: at(10, 14),
      isPermissionGranted: true,
      content: { body: "Trial" },
    });

    expect(await applyDatedReminders(() => days(70))).toBe(63);
    expect(notifications.scheduled).toHaveLength(64);
  });

  it("leaves room for a rhythm of a weekly trigger a day and the trial notice", async () => {
    // A Sunday that says something else makes the daily rhythm seven weekly triggers.
    const { applyDatedReminders, applyReminder, applyTrialNotice, notifications } =
      createAppTrialReminders({
        content: (weekday) => ({
          body: weekday === "sunday" ? "Review the week" : "Time to write",
        }),
      });
    await applyReminder({ cadence: "daily", time: { hour: 20, minute: 0 } }, true);
    await applyTrialNotice({
      trialEndsAt: at(10, 14),
      isPermissionGranted: true,
      content: { body: "Trial" },
    });

    expect(await applyDatedReminders(() => days(70))).toBe(56);
    expect(notifications.scheduled).toHaveLength(64);
  });

  it("counts neither its own window before nor an id the Package does not hold", async () => {
    const { applyDatedReminders, notifications } = createAppReminders();
    await Promise.all(
      ["app:own", `${REMINDER_PREFIX}own`].map((identifier) =>
        notifications.scheduleNotificationAsync({
          identifier,
          content: { body: "The app's own" },
          trigger: { type: "date", date: at(1, 9) },
        }),
      ),
    );
    await applyDatedReminders(() => days(64));

    expect(await applyDatedReminders(() => days(70))).toBe(64);
  });
});

describe("the id space", () => {
  it("keeps the window when a new rhythm applies, and the rhythm when the window is cleared", async () => {
    const { applyDatedReminders, applyReminder, notifications } = createAppReminders();
    await applyDatedReminders(() => days(2));

    await applyReminder({ cadence: "daily", time: { hour: 20, minute: 0 } }, true);
    expect(ids(notifications)).toEqual([
      `${DATED_PREFIX}0`,
      `${DATED_PREFIX}1`,
      `${REMINDER_PREFIX}rhythm-0`,
    ]);

    await applyDatedReminders(() => null);
    expect(ids(notifications)).toEqual([`${REMINDER_PREFIX}rhythm-0`]);
  });

  it("keeps the window when the rhythm is cleared and when the stored rhythm is scheduled again", async () => {
    const { applyDatedReminders, applyReminder, rescheduleStoredReminder, notifications } =
      createAppReminders();
    await applyReminder({ cadence: "daily", time: { hour: 20, minute: 0 } }, true);
    await applyDatedReminders(() => days(2));

    await rescheduleStoredReminder();
    await applyReminder(null, true);

    expect(ids(notifications)).toEqual([`${DATED_PREFIX}0`, `${DATED_PREFIX}1`]);
  });

  it("keeps the trial notice when the window is cleared, and the window when the notice is", async () => {
    const { applyDatedReminders, applyTrialNotice, notifications } = createAppTrialReminders();
    const content = { body: "Trial" };
    await applyTrialNotice({ trialEndsAt: at(10, 14), isPermissionGranted: true, content });
    await applyDatedReminders(() => days(1));

    await applyTrialNotice({ trialEndsAt: null, isPermissionGranted: true, content });
    expect(ids(notifications)).toEqual([`${DATED_PREFIX}0`]);

    await applyTrialNotice({ trialEndsAt: at(10, 14), isPermissionGranted: true, content });
    await applyDatedReminders(() => null);
    expect(ids(notifications)).toEqual([TRIAL_ID]);
  });

  it("never reaches an id the app schedules outside the prefix", async () => {
    const { applyDatedReminders, notifications } = createAppReminders();
    await notifications.scheduleNotificationAsync({
      identifier: "app:dated-0",
      content: { body: "The app's own" },
      trigger: { type: "date", date: at(1, 9) },
    });

    await applyDatedReminders(() => days(1));
    await applyDatedReminders(() => null);

    expect(ids(notifications)).toEqual(["app:dated-0"]);
  });
});

describe("the one queue", () => {
  it("runs a rhythm, a window and a cleared rhythm in the order they were called", async () => {
    const notifications = createFakeNotifications(GRANTED);
    const calls = recordWrites(notifications);
    const { applyDatedReminders, applyReminder } = createAppReminders({ notifications });

    const counts = await Promise.all([
      applyReminder({ cadence: "daily", time: { hour: 20, minute: 0 } }, true),
      applyDatedReminders(() => days(1)),
      applyReminder(null, true),
    ]);

    expect(counts).toEqual([undefined, 1, undefined]);
    expect(calls).toEqual([
      `schedule ${REMINDER_PREFIX}rhythm-0`,
      `schedule ${DATED_PREFIX}0`,
      `cancel ${REMINDER_PREFIX}rhythm-0`,
    ]);
  });

  it("of two windows called close together, schedules only the later one", async () => {
    const notifications = createFakeNotifications(GRANTED);
    const calls = recordWrites(notifications);
    let reads = 0;
    const read = notifications.getPermissionsAsync;
    notifications.getPermissionsAsync = async () => {
      reads += 1;
      return read();
    };
    const { applyDatedReminders } = createAppReminders({ notifications });
    const older = vi.fn(() => days(3));

    const counts = await Promise.all([
      applyDatedReminders(older),
      applyDatedReminders(() => [golden(20, 9)]),
    ]);

    expect(counts).toEqual(["replaced", 1]);
    expect(older).not.toHaveBeenCalled();
    expect(reads).toBe(1);
    expect(calls).toEqual([`schedule ${DATED_PREFIX}0`]);
    expect(notifications.scheduled.map(({ content }) => content.body)).toEqual([
      "Golden hour, day 20",
    ]);
  });

  it("runs a window whose turn started before the next call, and then the next one", async () => {
    const notifications = createFakeNotifications(GRANTED);
    const read = notifications.getPermissionsAsync;
    const held: { release?: () => void } = {};
    const released = new Promise<void>((resolve) => {
      held.release = resolve;
    });
    let reads = 0;
    notifications.getPermissionsAsync = async () => {
      reads += 1;
      await released;
      return read();
    };
    const { applyDatedReminders } = createAppReminders({ notifications });
    const older = vi.fn(() => days(3));

    const first = applyDatedReminders(older);
    await vi.waitFor(() => {
      expect(reads).toBe(1);
    });
    const second = applyDatedReminders(() => [golden(20, 9)]);
    held.release?.();

    expect(await Promise.all([first, second])).toEqual([3, 1]);
    expect(older).toHaveBeenCalledOnce();
    expect(notifications.scheduled.map(({ content }) => content.body)).toEqual([
      "Golden hour, day 20",
    ]);
  });

  it("rejects to the caller when compute throws, keeps the window before and runs the next call", async () => {
    const { applyDatedReminders, notifications } = createAppReminders();
    await applyDatedReminders(() => days(2));
    const failure = new Error("no place");

    await expect(
      applyDatedReminders(() => {
        throw failure;
      }),
    ).rejects.toBe(failure);

    expect(datedIds(notifications)).toEqual([`${DATED_PREFIX}0`, `${DATED_PREFIX}1`]);
    expect(await applyDatedReminders(() => days(1))).toBe(1);
  });

  it("rejects to the caller of a failed call, and runs the next one", async () => {
    const notifications = createFakeNotifications(GRANTED);
    const { applyDatedReminders } = createAppReminders({ notifications });
    const failure = new Error("native failure");
    const schedule = notifications.scheduleNotificationAsync;
    notifications.scheduleNotificationAsync = () => Promise.reject(failure);

    await expect(applyDatedReminders(() => days(1))).rejects.toBe(failure);

    notifications.scheduleNotificationAsync = schedule;
    expect(await applyDatedReminders(() => days(1))).toBe(1);
  });
});

describe("applyDatedReminders' types", () => {
  it("takes expo-notifications' module whole, and types the content as the SDK does", () => {
    expectTypeOf(applyExpoWindow).parameter(0).toEqualTypeOf<ExpoNotifications>();
    expectTypeOf(applyExpoWindow).returns.toEqualTypeOf<Promise<number | "replaced">>();
    expectTypeOf(applyMistypedWindow).returns.toEqualTypeOf<Promise<number | "replaced">>();
  });

  it("refuses an async compute, whose wait would hold the queue", () => {
    // The check is the helper's `@ts-expect-error`, which fails the type check once the call compiles.
    expectTypeOf(applyAsyncWindow).parameter(0).toEqualTypeOf<ExpoNotifications>();
  });
});
