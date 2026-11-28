const MINUTE_MS = 60_000;

/** The zone to read the clock in, and the hour cycle when the app overrides the device's. */
export type TimeLabelOptions = {
  /** An IANA time zone, such as `Europe/Warsaw`. */
  timeZone: string;
  /** `true` for a 12-hour clock, `false` for 24-hour. The device's locale decides when it is left out. */
  hour12?: boolean;
};

function deviceHour12(): boolean | undefined {
  return new Intl.DateTimeFormat(undefined, { hour: "numeric" }).resolvedOptions().hour12;
}

/**
 * The hour cycle of the device's own locale, the one `timeLabel` reads when the app passes no
 * `hour12`: `"h12"` for a 12-hour clock, `"h23"` for a 24-hour one. An app hands it to a widget that
 * cannot import the Package. An engine that reports no `hour12` reads as `"h23"`.
 */
export function deviceHourCycle(): "h12" | "h23" {
  return deviceHour12() === true ? "h12" : "h23";
}

/**
 * The wall-clock time of `date` in `options.timeZone`, rounded to the nearest minute: `06:47`,
 * `6:47 AM`. 06:46:29 reads 06:46 and 06:46:30 reads 06:47.
 */
export function timeLabel(language: string, date: Date, options: TimeLabelOptions): string {
  const hour12 = options.hour12 ?? deviceHour12();
  const rounded = new Date(Math.round(date.getTime() / MINUTE_MS) * MINUTE_MS);
  const hourCycle: Intl.DateTimeFormatOptions =
    hour12 === undefined ? {} : { hourCycle: hour12 ? "h12" : "h23" };

  return new Intl.DateTimeFormat(language, {
    hour: hour12 === false ? "2-digit" : "numeric",
    minute: "2-digit",
    timeZone: options.timeZone,
    ...hourCycle,
  }).format(rounded);
}
