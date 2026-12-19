import { calendarDaysBefore } from "#src/calendar/calendar.ts";

import { dayMonthLabel, dayMonthYearLabel, sentenceCase } from "./labels.ts";

/** The words for the two days a label names, already translated into the app's language. */
export interface RelativeDayLabels {
  today: string;
  yesterday: string;
}

/**
 * How long ago a day was, the way a list of entries reads it: today, yesterday, the weekday inside
 * the last week, then the day and month, with the year outside the current one. A later day reads
 * as today.
 */
export function relativeDayLabel(
  language: string,
  date: Date,
  labels: RelativeDayLabels,
  now: Date = new Date(),
): string {
  const days = calendarDaysBefore(date, now);

  if (days <= 0) {
    return labels.today;
  }
  if (days === 1) {
    return labels.yesterday;
  }
  if (days < 7) {
    const weekday = new Intl.DateTimeFormat(language, { weekday: "long" }).format(date);

    return sentenceCase(weekday, language);
  }

  if (date.getFullYear() !== now.getFullYear()) {
    return dayMonthYearLabel(language, date);
  }

  return dayMonthLabel(language, date);
}
