import { describe, expect, expectTypeOf, it } from "vite-plus/test";
import { z } from "zod";

import { REMINDER_CADENCES, reminderSettingSchema, WEEKDAYS } from "#src/index.ts";
import type { ReminderSetting } from "#src/index.ts";

const time = { hour: 20, minute: 0 };

describe("reminderSettingSchema", () => {
  it.each([
    { cadence: "daily", time },
    { cadence: "notNow", time: { hour: 0, minute: 59 } },
    { cadence: "selectedDays", time: { hour: 23, minute: 0 }, days: ["monday", "sunday"] },
    { cadence: "selectedDays", time, days: [] },
    { cadence: "weekly", time, day: "friday" },
    { cadence: "weekly", time, day: null },
  ] satisfies ReminderSetting[])("parses a stored $cadence rhythm", (setting) => {
    expect(z.parse(reminderSettingSchema, JSON.parse(JSON.stringify(setting)))).toEqual(setting);
  });

  it.each(WEEKDAYS)("parses %s, a weekday of WEEKDAYS", (day) => {
    const setting: ReminderSetting = { cadence: "weekly", time, day };

    expect(z.parse(reminderSettingSchema, setting)).toEqual(setting);
  });

  it.each(REMINDER_CADENCES)("parses %s, a cadence of REMINDER_CADENCES", (cadence) => {
    expect(z.parse(reminderSettingSchema, { cadence, time, days: [], day: null })).toMatchObject({
      cadence,
    });
  });

  it.each([
    ["an hour past 23", { cadence: "daily", time: { hour: 24, minute: 0 } }],
    ["a minute past 59", { cadence: "daily", time: { hour: 20, minute: 60 } }],
    ["a fractional hour", { cadence: "daily", time: { hour: 20.5, minute: 0 } }],
    ["an unknown cadence", { cadence: "monthly", time }],
    ["an unknown weekday", { cadence: "weekly", time, day: "funday" }],
    ["a weekly rhythm without its day", { cadence: "weekly", time }],
    ["selected days without their days", { cadence: "selectedDays", time }],
    ["no time", { cadence: "daily" }],
  ])("rejects %s", (_, stored) => {
    expect(z.safeParse(reminderSettingSchema, stored).success).toBe(false);
  });

  it("parses to a ReminderSetting, and nests in an app's nullable storage entry", () => {
    const entry = z.nullable(reminderSettingSchema);

    expect(entry.parse(null)).toBeNull();
    expectTypeOf(entry.parse(null)).toEqualTypeOf<ReminderSetting | null>();
  });
});
