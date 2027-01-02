/** Where the app keeps the days it was opened, as `YYYY-MM-DD` keys; an empty list for none. */
export type DaysOpenedStorage = {
  read: () => readonly string[];
  write: (days: readonly string[]) => void;
};

/** The days the app must have been opened before each ask, counted anew after every ask. */
export type DaysOpenedConfig = {
  /** How many distinct days earn an ask; 2 keeps the first ask off the day of the install. */
  count: number;
  storage: DaysOpenedStorage;
};

const DAY_MS = 24 * 60 * 60 * 1000;

/** The device's calendar day as `YYYY-MM-DD`. */
export function dayKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${date.getFullYear()}-${month}-${day}`;
}

/** The device's calendar day as a UTC midnight, so two of them are whole days apart. */
function utcDay(date: Date): number {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
}

/** The calendar days from `from` to `to`, whatever the hour or a DST change between them. */
export function calendarDaysBetween(from: Date, to: Date): number {
  return (utcDay(to) - utcDay(from)) / DAY_MS;
}

/** The days after the day of the last ask, or every day when there was none. */
function daysSince(days: readonly string[], lastAskedAt: number | null): readonly string[] {
  if (lastAskedAt === null) {
    return days;
  }

  const askedOn = dayKey(new Date(lastAskedAt));
  return days.filter((day) => day > askedOn);
}

/** Whether the list holds the `count` days since the last ask that earn the next one. */
export function hasReachedCount(
  days: readonly string[],
  count: number,
  lastAskedAt: number | null,
): boolean {
  return daysSince(days, lastAskedAt).length >= count;
}

/**
 * The days since the last ask with `date` added, or the same list when there is nothing to add: it
 * holds `count` days or the day already, or `date` is the day of the ask.
 */
export function withDayOpened(
  days: readonly string[],
  date: Date,
  { count, lastAskedAt }: { count: number; lastAskedAt: number | null },
): readonly string[] {
  const key = dayKey(date);
  const counted = daysSince(days, lastAskedAt);
  const isSinceLastAsk = daysSince([key], lastAskedAt).length > 0;

  if (counted.length >= count || counted.includes(key) || !isSinceLastAsk) {
    return days;
  }

  return [...counted, key];
}
