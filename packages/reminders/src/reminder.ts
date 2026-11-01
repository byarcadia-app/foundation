/** The four rhythms. `notNow` is an answer too: the person declined, and nothing is scheduled. */
export const REMINDER_CADENCES = ["daily", "selectedDays", "weekly", "notNow"] as const;

export type ReminderCadence = (typeof REMINDER_CADENCES)[number];

/** The seven days, Monday first, as a week reads; iOS's Sunday-first numbering stays in the trigger. */
export const WEEKDAYS = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
] as const;

export type Weekday = (typeof WEEKDAYS)[number];

/**
 * Wall-clock local time, with no timezone: a trigger fires in the zone the device is in, so 20:00
 * stays 20:00 after a flight, and daylight saving needs no handling.
 */
export type ReminderTime = { hour: number; minute: number };

/**
 * A rhythm with what it needs and nothing more: `daily` and `notNow` name no day, `selectedDays`
 * takes a set, and `weekly` one day, or `null` until the person picks one.
 */
export type ReminderSetting =
  | { cadence: "daily" | "notNow"; time: ReminderTime }
  | { cadence: "selectedDays"; time: ReminderTime; days: Weekday[] }
  | { cadence: "weekly"; time: ReminderTime; day: Weekday | null };

/** The days a rhythm reminds on, in `WEEKDAYS`' order and each once. */
export function remindedWeekdays(setting: ReminderSetting): readonly Weekday[] {
  switch (setting.cadence) {
    case "daily":
      return WEEKDAYS;
    case "selectedDays":
      return WEEKDAYS.filter((weekday) => setting.days.includes(weekday));
    case "weekly":
      return setting.day === null ? [] : [setting.day];
    case "notNow":
      return [];
  }
}

/** Whether the rhythm reminds on `weekday`; `null`, no answer yet, reminds on none. */
export function rhythmCovers(setting: ReminderSetting | null, weekday: Weekday): boolean {
  return setting !== null && remindedWeekdays(setting).includes(weekday);
}

/**
 * The rhythm with `weekday` added, still one rhythm: not now becomes a weekly rhythm on that day,
 * and two days become selected days, in `WEEKDAYS`' order.
 */
export function withWeekday(setting: ReminderSetting, weekday: Weekday): ReminderSetting {
  switch (setting.cadence) {
    case "daily":
      return setting;
    case "notNow":
      return { cadence: "weekly", time: setting.time, day: weekday };
    case "selectedDays":
      return {
        ...setting,
        days: WEEKDAYS.filter((day) => day === weekday || setting.days.includes(day)),
      };
    case "weekly":
      if (setting.day === null || setting.day === weekday) {
        return { ...setting, day: weekday };
      }
      return {
        cadence: "selectedDays",
        time: setting.time,
        days: WEEKDAYS.filter((day) => day === weekday || day === setting.day),
      };
  }
}

/**
 * A time on today's date, for a time picker that takes a `Date`. Today's, since a fixed epoch date
 * would put a picker that grows a date column in 1970.
 */
export function reminderTimeToDate({ hour, minute }: ReminderTime): Date {
  const date = new Date();
  date.setHours(hour, minute, 0, 0);
  return date;
}

export function reminderTimeFromDate(date: Date): ReminderTime {
  return { hour: date.getHours(), minute: date.getMinutes() };
}
