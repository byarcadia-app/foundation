import * as z from "zod/mini";

import type { ReminderSetting } from "./reminder.ts";

const timeSchema = z.object({
  hour: z.int().check(z.minimum(0), z.maximum(23)),
  minute: z.int().check(z.minimum(0), z.maximum(59)),
});

// Spelled out, not derived from `WEEKDAYS`: a stored schema keeps parsing what earlier versions
// wrote. The annotation below fails the build when it accepts more than the type, and
// `schema.test.ts` fails when it accepts less.
const weekdaySchema = z.enum([
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
]);

/**
 * A stored rhythm, for the app's storage registry. Its input type is the setting too, so a write
 * through `@byarcadia-app/storage` takes a `ReminderSetting` and nothing else.
 */
export const reminderSettingSchema: z.ZodMiniType<ReminderSetting, ReminderSetting> =
  z.discriminatedUnion("cadence", [
    z.object({ cadence: z.enum(["daily", "notNow"]), time: timeSchema }),
    z.object({
      cadence: z.literal("selectedDays"),
      time: timeSchema,
      days: z.array(weekdaySchema),
    }),
    z.object({ cadence: z.literal("weekly"), time: timeSchema, day: z.nullable(weekdaySchema) }),
  ]);
