/** A day as a span of time. A day on the calendar counts from local midnight instead. */
export declare const DAY_MS = 864e5;
/** Whether two moments fall on the same calendar day. */
export declare function isSameDay(date: Date, other: Date): boolean;
/** Whether two moments fall in the same calendar month of the same year. */
export declare function isSameMonth(date: Date, other: Date): boolean;
/**
 * The first day of the month `months` away, at midnight. A month keeps no day of its own: the 31st
 * shifted by a month would otherwise skip a shorter month.
 */
export declare function shiftMonth(date: Date, months: number): Date;
/**
 * The same day of the month `months` back, at midnight, clamped to that month's last day: 31 March
 * a month back is the last day of February, never 3 March.
 */
export declare function sameDayMonthsBefore(date: Date, months: number): Date;
/** The Monday at midnight that opens the week `date` falls in. */
export declare function startOfWeek(date: Date): Date;
/** The weekday, the day and the month: `Sunday, November 1`, `niedziela, 1 listopada`. */
export declare function fullDateLabel(language: string, date: Date): string;
/**
 * The day and the month, with no weekday: `November 1`, `1 listopada`. Polish declines a weekday
 * after a preposition, and `Intl` only ever names it in the nominative.
 */
export declare function dayMonthLabel(language: string, date: Date): string;
/** The day, the month and the year: `November 1, 2026`, `1 listopada 2026`. */
export declare function dayMonthYearLabel(language: string, date: Date): string;
/**
 * The short weekday, the day, the month and the year: `Mon, June 21, 2027`, `pon., 21 czerwca 2027`.
 * The order follows the language, so `en-GB` reads `Mon, 21 June 2027`.
 */
export declare function weekdayDayMonthYearLabel(language: string, date: Date): string;
/**
 * The month alone inside the year of `now`, with the year outside it: `January`, `November 2025`.
 * Two months a year apart never read as one.
 */
export declare function monthLabel(language: string, date: Date, now?: Date): string;
/** The month with its year always, for a label read away from the moment it was made. */
export declare function monthYearLabel(language: string, date: Date): string;
/** The label with its first letter capitalised: `Intl` names a Polish weekday or month in lower case. */
export declare function sentenceCase(label: string, language: string): string;
/** The device's calendar day as `YYYY-MM-DD`, for a route segment or a key. */
export declare function daySegment(date: Date): string;
/** A `YYYY-MM-DD` segment read back as that day at local midnight, or `null` for anything else, such as a day that does not exist. */
export declare function dayOfSegment(segment: string): Date | null;
/**
 * `written` for the screen, `0 h 42 m`; `short`, `0h 42m`, where the line has no room; `trimmed`,
 * `42 m`, and `shortTrimmed`, `42m`, the same two with zero hours left out; `spoken` for a screen
 * reader, `42 minutes`.
 */
type DurationLabelStyle = "written" | "trimmed" | "short" | "shortTrimmed" | "spoken";
/**
 * `written`, `−2 m 45 s`, beside a `written` or `trimmed` duration; `short`, `−2m 45s`, beside a
 * `short` or `shortTrimmed` one; `long`, `−2 min 45 s`, with no duration beside it; `spoken`, `minus
 * 2 minutes 45 seconds`, for a screen reader.
 */
type DurationChangeLabelStyle = "written" | "long" | "short" | "spoken";
/**
 * A duration in hours and minutes, rounded to the nearest minute: `9 h 12 m`, `9 Std. 12 Min.`,
 * `9 godz. 12 min`. Under an hour, `written` reads `0 h 05 m` and `trimmed` `5 m`. A no-break space
 * (U+00A0), or none in a short English, French or Spanish one, joins a count to its unit: a line wraps between parts.
 */
export declare function durationLabel(language: string, seconds: number, style?: DurationLabelStyle): string;
/**
 * How much a duration changed, signed and rounded to the nearest second: `−2 m 45 s`,
 * `−2 min 45 s`, `−2m 45s`, `+1 h 02 min 45 s`. The largest unit leads, each one after it takes two
 * digits, and no change reads `0 s` with no sign. A no-break space, or none, joins count and unit.
 */
export declare function durationChangeLabel(language: string, seconds: number, style: DurationChangeLabelStyle): string;
/** The month as `YYYY-MM`, for a route segment or a key. */
export declare function monthSegment(date: Date): string;
/** A `YYYY-MM` segment read back as its month's first day at midnight, or `null` for anything else. */
export declare function monthOfSegment(segment: string): Date | null;
/** The words for the two days a label names, already translated into the app's language. */
interface RelativeDayLabels {
  today: string;
  yesterday: string;
}
/** How `relativeDayLabel` reads the moment, the weekday and a later day. */
type RelativeDayLabelOptions = {
  /** The moment the days count back from. Defaults to the time of the call. */
  now?: Date;
  /** `"sentence"` capitalises the weekday, `"intl"` keeps the case `Intl` gives it. Defaults to `"sentence"`. */
  weekdayCase?: "sentence" | "intl";
  /** `"today"` reads a day after `now` as `labels.today`, `"date"` as its date. Defaults to `"today"`. */
  laterDay?: "today" | "date";
};
/**
 * How long ago a day was, the way a list of entries reads it: today, yesterday, the weekday inside
 * the last week, then the day and month, with the year outside the current one. A later day reads
 * as today unless `options.laterDay` is `"date"`. A `Date` in place of the options is `now`.
 */
export declare function relativeDayLabel(language: string, date: Date, labels: RelativeDayLabels, options?: Date | RelativeDayLabelOptions): string;
/** The zone to read the clock in, and the hour cycle when the app overrides the device's. */
type TimeLabelOptions = {
  /** An IANA time zone, such as `Europe/Warsaw`. */
  timeZone: string;
  /** `true` for a 12-hour clock, `false` for 24-hour. The device's locale decides when it is left out. */
  hour12?: boolean;
};
/**
 * The device's hour cycle, the one `timeLabel` reads when the app passes no `hour12`: `"h12"` or
 * `"h23"`. An engine that reports no `hour12` reads as `"h23"`, where `timeLabel` follows its
 * `language`.
 */
export declare function deviceHourCycle(): "h12" | "h23";
/**
 * The wall-clock time of `date` in `options.timeZone`, rounded to the nearest minute: `06:47`,
 * `6:47 AM`. 06:46:29 reads 06:46 and 06:46:30 reads 06:47.
 */
export declare function timeLabel(language: string, date: Date, options: TimeLabelOptions): string;
/** How `shortDayMonthLabel` treats the year. */
type ShortDayMonthLabelOptions = {
  /** `"other"` adds the year outside the year of `now`, `"never"` leaves it out. Defaults to `"other"`. */
  year?: "other" | "never";
  /** The moment the current year is read from. Defaults to the time of the call. */
  now?: Date;
};
/** A birthday: the month from 1 to 12, the day, and the year when it is known. */
type BirthdayParts = {
  month: number;
  day: number;
  year?: number;
};
/**
 * The day and the short month in the device's time zone: `Nov 1`, `1 lis`. The year follows
 * outside the year of `now`, `Nov 1, 2025`, unless `options.year` is `"never"`.
 */
export declare function shortDayMonthLabel(language: string, date: Date, options?: ShortDayMonthLabelOptions): string;
/**
 * A birthday as the day and the short month, with the year when it is known: `Mar 4`,
 * `Mar 4, 1990`. The parts are read in UTC, so no time zone moves the day. A day the calendar
 * lacks, such as 30 February, throws a `RangeError`.
 */
export declare function birthdayLabel(language: string, birthday: BirthdayParts): string;
/** The words for the days a label names ahead, already translated into the app's language. */
interface UpcomingDayLabels {
  today: string;
  tomorrow: string;
  /**
   * Wraps the date of a later day, such as `(date) => t("reminder.onDate", { date })` for
   * `on December 3`: a language puts a preposition before a date and none before today or tomorrow.
   * The date stands alone when it is left out.
   */
  date?: (dateLabel: string) => string;
}
/** The zone to count the days in, and the moment to count from. */
type UpcomingDayLabelOptions = {
  /** An IANA time zone, such as `Asia/Tokyo`. The device's zone when it is left out. */
  timeZone?: string;
  /** The time of the call when it is left out. */
  now?: Date;
};
/**
 * When a day ahead comes, the way a schedule reads it: today, tomorrow, then the day and month,
 * with the year outside the current one. Days count, and the date reads, in `timeZone`.
 * An earlier day reads as today.
 */
export declare function upcomingDayLabel(language: string, date: Date, labels: UpcomingDayLabels, { timeZone, now }?: UpcomingDayLabelOptions): string;
export type { BirthdayParts, DurationChangeLabelStyle, DurationLabelStyle, RelativeDayLabelOptions, RelativeDayLabels, ShortDayMonthLabelOptions, TimeLabelOptions, UpcomingDayLabelOptions, UpcomingDayLabels };