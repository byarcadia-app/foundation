/** The weekday, the day and the month: `Sunday, November 1`, `niedziela, 1 listopada`. */
export function fullDateLabel(language: string, date: Date): string {
  return new Intl.DateTimeFormat(language, {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(date);
}

/**
 * The day and the month, with no weekday: `November 1`, `1 listopada`. Polish declines a weekday
 * after a preposition, and `Intl` only ever names it in the nominative.
 */
export function dayMonthLabel(language: string, date: Date): string {
  return new Intl.DateTimeFormat(language, { day: "numeric", month: "long" }).format(date);
}

/** The day, the month and the year: `November 1, 2026`, `1 listopada 2026`. */
export function dayMonthYearLabel(language: string, date: Date): string {
  return new Intl.DateTimeFormat(language, {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

/**
 * The short weekday, the day, the month and the year: `Mon, June 21, 2027`, `pon., 21 czerwca 2027`.
 * The order follows the language, so `en-GB` reads `Mon, 21 June 2027`.
 */
export function weekdayDayMonthYearLabel(language: string, date: Date): string {
  return new Intl.DateTimeFormat(language, {
    weekday: "short",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

/**
 * The month alone inside the year of `now`, with the year outside it: `January`, `November 2025`.
 * Two months a year apart never read as one.
 */
export function monthLabel(language: string, date: Date, now: Date = new Date()): string {
  if (date.getFullYear() !== now.getFullYear()) {
    return monthYearLabel(language, date);
  }

  return new Intl.DateTimeFormat(language, { month: "long" }).format(date);
}

/** The month with its year always, for a label read away from the moment it was made. */
export function monthYearLabel(language: string, date: Date): string {
  return new Intl.DateTimeFormat(language, { month: "long", year: "numeric" }).format(date);
}

/** The label with its first letter capitalised: `Intl` names a Polish weekday or month in lower case. */
export function sentenceCase(label: string, language: string): string {
  return label.charAt(0).toLocaleUpperCase(language) + label.slice(1);
}
