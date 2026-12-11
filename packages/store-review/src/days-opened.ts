/** Where the app keeps the days it was opened, as `YYYY-MM-DD` keys; an empty list for none. */
export type DaysOpenedStorage = {
  read: () => readonly string[];
  write: (days: readonly string[]) => void;
};

/** The days the app must have been opened before the first ask. */
export type DaysOpenedConfig = {
  /** How many distinct days earn the first ask. The stored list stops growing at it. */
  count: number;
  storage: DaysOpenedStorage;
};

/** The device's calendar day as `YYYY-MM-DD`. */
function dayKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${date.getFullYear()}-${month}-${day}`;
}

/** Whether the list holds the `count` days that earn the first ask. */
export function hasReachedCount(days: readonly string[], count: number): boolean {
  return days.length >= count;
}

/** The days with `date` added, or the same list once it holds `count` days or already holds the day. */
export function withDayOpened(
  days: readonly string[],
  date: Date,
  count: number,
): readonly string[] {
  const key = dayKey(date);

  if (hasReachedCount(days, count) || days.includes(key)) {
    return days;
  }

  return [...days, key];
}
