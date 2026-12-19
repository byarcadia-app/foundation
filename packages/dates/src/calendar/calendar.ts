/** A day as a span of time. A day on the calendar counts from local midnight instead. */
export const DAY_MS = 86_400_000;

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/** Calendar days from `date` to `now`, midnight to midnight: 23:59 and 00:01 are a day apart. */
export function calendarDaysBefore(date: Date, now: Date): number {
  // A day that changes the clock lasts 23 or 25 hours, so the span rounds to whole days.
  return Math.round((startOfDay(now).getTime() - startOfDay(date).getTime()) / DAY_MS);
}

/** Whether two moments fall on the same calendar day. */
export function isSameDay(date: Date, other: Date): boolean {
  return calendarDaysBefore(date, other) === 0;
}

/** Whether two moments fall in the same calendar month of the same year. */
export function isSameMonth(date: Date, other: Date): boolean {
  return date.getFullYear() === other.getFullYear() && date.getMonth() === other.getMonth();
}

/**
 * The first day of the month `months` away, at midnight. A month keeps no day of its own: the 31st
 * shifted by a month would otherwise skip a shorter month.
 */
export function shiftMonth(date: Date, months: number): Date {
  return new Date(date.getFullYear(), date.getMonth() + months, 1);
}

/**
 * The same day of the month `months` back, at midnight, clamped to that month's last day: 31 March
 * a month back is the last day of February, never 3 March.
 */
export function sameDayMonthsBefore(date: Date, months: number): Date {
  const day = new Date(date.getFullYear(), date.getMonth() - months, 1);
  const lastDay = new Date(day.getFullYear(), day.getMonth() + 1, 0).getDate();

  day.setDate(Math.min(date.getDate(), lastDay));

  return day;
}

/** The Monday at midnight that opens the week `date` falls in. */
export function startOfWeek(date: Date): Date {
  const monday = startOfDay(date);
  // `getDay()` counts from Sunday, so a Sunday closes the week rather than opening it.
  const daysSinceMonday = (monday.getDay() + 6) % 7;

  monday.setDate(monday.getDate() - daysSinceMonday);

  return monday;
}
