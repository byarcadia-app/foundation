import { calendarDaysBefore } from "#src/calendar/calendar.ts";

import { dayMonthLabel, dayMonthYearLabel, sentenceCase } from "./labels.ts";

/** The words for the two days a label names, already translated into the app's language. */
export interface RelativeDayLabels {
  today: string;
  yesterday: string;
}

/** How `relativeDayLabel` reads the moment, the weekday and a later day. */
export type RelativeDayLabelOptions = {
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
export function relativeDayLabel(
  language: string,
  date: Date,
  labels: RelativeDayLabels,
  options: Date | RelativeDayLabelOptions = {},
): string {
  const {
    now = new Date(),
    weekdayCase = "sentence",
    laterDay = "today",
  } = options instanceof Date ? { now: options } : options;
  const days = calendarDaysBefore(date, now);
  const isLaterDate = days < 0 && laterDay === "date";

  if (days <= 0 && !isLaterDate) {
    return labels.today;
  }
  if (days === 1) {
    return labels.yesterday;
  }
  if (days > 1 && days < 7) {
    const weekday = new Intl.DateTimeFormat(language, { weekday: "long" }).format(date);

    return weekdayCase === "intl" ? weekday : sentenceCase(weekday, language);
  }

  if (date.getFullYear() !== now.getFullYear()) {
    return dayMonthYearLabel(language, date);
  }

  return dayMonthLabel(language, date);
}
