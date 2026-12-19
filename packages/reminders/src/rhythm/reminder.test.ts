import { afterEach, describe, expect, it, vi } from "vite-plus/test";

import { reminderTimeFromDate, reminderTimeToDate, rhythmCovers, withWeekday } from "#src/index.ts";
import type { ReminderSetting } from "#src/index.ts";

const time = { hour: 20, minute: 0 };

describe("rhythmCovers", () => {
  it.each([
    ["a daily rhythm", { cadence: "daily", time }, true],
    ["selected days that name it", { cadence: "selectedDays", time, days: ["friday"] }, true],
    ["selected days that leave it out", { cadence: "selectedDays", time, days: ["monday"] }, false],
    ["a weekly rhythm on it", { cadence: "weekly", time, day: "friday" }, true],
    ["a weekly rhythm on another day", { cadence: "weekly", time, day: "monday" }, false],
    ["a weekly rhythm with no day", { cadence: "weekly", time, day: null }, false],
    ["not now", { cadence: "notNow", time }, false],
    ["no answer yet", null, false],
  ] satisfies [string, ReminderSetting | null, boolean][])(
    "says whether %s reminds on Friday",
    (_, setting, isCovered) => {
      expect(rhythmCovers(setting, "friday")).toBe(isCovered);
    },
  );
});

describe("withWeekday", () => {
  it("keeps a daily rhythm, which names every day already", () => {
    const daily: ReminderSetting = { cadence: "daily", time };

    expect(withWeekday(daily, "friday")).toBe(daily);
  });

  it("turns not now into a weekly rhythm on the day, at its time", () => {
    expect(withWeekday({ cadence: "notNow", time: { hour: 8, minute: 15 } }, "friday")).toEqual({
      cadence: "weekly",
      time: { hour: 8, minute: 15 },
      day: "friday",
    });
  });

  it("adds the day to selected days, in the week's order", () => {
    expect(
      withWeekday({ cadence: "selectedDays", time, days: ["sunday", "monday"] }, "friday"),
    ).toEqual({ cadence: "selectedDays", time, days: ["monday", "friday", "sunday"] });
  });

  it("keeps selected days that name the day already", () => {
    expect(withWeekday({ cadence: "selectedDays", time, days: ["friday"] }, "friday")).toEqual({
      cadence: "selectedDays",
      time,
      days: ["friday"],
    });
  });

  it("gives a weekly rhythm with no day the day", () => {
    expect(withWeekday({ cadence: "weekly", time, day: null }, "friday")).toEqual({
      cadence: "weekly",
      time,
      day: "friday",
    });
  });

  it("turns a weekly rhythm on another day into both days", () => {
    expect(withWeekday({ cadence: "weekly", time, day: "sunday" }, "friday")).toEqual({
      cadence: "selectedDays",
      time,
      days: ["friday", "sunday"],
    });
  });
});

describe("reminder times and dates", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("puts a time on today's date, for a time picker that takes a Date", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 9, 31, 14, 45, 12, 500));

    expect(reminderTimeToDate({ hour: 7, minute: 30 })).toEqual(new Date(2026, 9, 31, 7, 30, 0, 0));
  });

  it("reads the hour and minute of a date the picker returns", () => {
    expect(reminderTimeFromDate(new Date(2026, 0, 2, 21, 5, 59))).toEqual({ hour: 21, minute: 5 });
  });
});
