import { calendarDaysBefore } from "./calendar.ts";
import { sentenceCase } from "./labels.ts";

/** The words for the two days a label names, already translated into the app's language. */
export interface RelativeDayLabels {
  today: string;
  yesterday: string;
}

/**
 * How long ago a day was, the way a card reads it: today, yesterday, the weekday inside the last
 * week, then the day and month, with the year outside the current one. A later day reads as today.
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

  const options: Intl.DateTimeFormatOptions = { day: "numeric", month: "long" };
  if (date.getFullYear() !== now.getFullYear()) {
    options.year = "numeric";
  }

  return new Intl.DateTimeFormat(language, options).format(date);
}
