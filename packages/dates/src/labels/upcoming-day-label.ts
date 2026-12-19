import { DAY_MS } from "#src/calendar/calendar.ts";

/** The words for the days a label names ahead, already translated into the app's language. */
export interface UpcomingDayLabels {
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
export type UpcomingDayLabelOptions = {
  /** An IANA time zone, such as `Asia/Tokyo`. The device's zone when it is left out. */
  timeZone?: string;
  /** The time of the call when it is left out. */
  now?: Date;
};

type ZonedDay = { year: number; dayNumber: number };

function zonedDay(date: Date, timeZone: string | undefined): ZonedDay {
  // Hermes formats no parts, so each field is a format of its own.
  const field = (option: Intl.DateTimeFormatOptions): number =>
    Number(new Intl.DateTimeFormat("en-US", { ...option, timeZone }).format(date));
  const year = field({ year: "numeric" });
  const month = field({ month: "numeric" });
  const day = field({ day: "numeric" });

  return { year, dayNumber: Date.UTC(year, month - 1, day) / DAY_MS };
}

/**
 * When a day ahead comes, the way a schedule reads it: today, tomorrow, then the day and month,
 * with the year outside the current one. Days count, and the date reads, in `timeZone`.
 * An earlier day reads as today.
 */
export function upcomingDayLabel(
  language: string,
  date: Date,
  labels: UpcomingDayLabels,
  { timeZone, now = new Date() }: UpcomingDayLabelOptions = {},
): string {
  const day = zonedDay(date, timeZone);
  const nowDay = zonedDay(now, timeZone);
  const days = day.dayNumber - nowDay.dayNumber;

  if (days <= 0) {
    return labels.today;
  }
  if (days === 1) {
    return labels.tomorrow;
  }

  const yearOption: Intl.DateTimeFormatOptions =
    day.year === nowDay.year ? {} : { year: "numeric" };
  const dateLabel = new Intl.DateTimeFormat(language, {
    day: "numeric",
    month: "long",
    timeZone,
    ...yearOption,
  }).format(date);

  return labels.date === undefined ? dateLabel : labels.date(dateLabel);
}
