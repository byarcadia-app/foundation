/** How `shortDayMonthLabel` treats the year. */
export type ShortDayMonthLabelOptions = {
  /** `"other"` adds the year outside the year of `now`, `"never"` leaves it out. Defaults to `"other"`. */
  year?: "other" | "never";
  /** The moment the current year is read from. Defaults to the time of the call. */
  now?: Date;
};

/** A birthday: the month from 1 to 12, the day, and the year when it is known. */
export type BirthdayParts = {
  month: number;
  day: number;
  year?: number;
};

// A leap year, so 29 February reads when the birthday has no year.
const ANCHOR_YEAR = 2000;

/**
 * The day and the short month in the device's time zone: `Nov 1`, `1 lis`. The year follows
 * outside the year of `now`, `Nov 1, 2025`, unless `options.year` is `"never"`.
 */
export function shortDayMonthLabel(
  language: string,
  date: Date,
  options: ShortDayMonthLabelOptions = {},
): string {
  const now = options.now ?? new Date();
  const withYear = options.year !== "never" && date.getFullYear() !== now.getFullYear();

  return new Intl.DateTimeFormat(language, {
    day: "numeric",
    month: "short",
    ...(withYear ? { year: "numeric" } : {}),
  }).format(date);
}

/**
 * A birthday as the day and the short month, with the year when it is known: `Mar 4`,
 * `Mar 4, 1990`. The parts are read in UTC, so no time zone moves the day. A day the calendar
 * lacks, such as 30 February, throws a `RangeError`.
 */
export function birthdayLabel(language: string, birthday: BirthdayParts): string {
  const date = new Date(0);

  date.setUTCFullYear(birthday.year ?? ANCHOR_YEAR, birthday.month - 1, birthday.day);

  if (date.getUTCMonth() !== birthday.month - 1 || date.getUTCDate() !== birthday.day) {
    throw new RangeError(`Not a day of the calendar: ${birthday.month}/${birthday.day}`);
  }

  return new Intl.DateTimeFormat(language, {
    day: "numeric",
    month: "short",
    ...(birthday.year === undefined ? {} : { year: "numeric" }),
    timeZone: "UTC",
  }).format(date);
}
