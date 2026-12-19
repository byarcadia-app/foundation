import { afterEach, describe, expect, it, vi } from "vite-plus/test";

import { deviceHourCycle, timeLabel } from "#src/index.ts";
import type { TimeLabelOptions } from "#src/index.ts";

// 06:46:29 and 06:46:30 on 23 November 2026 in New York, UTC−5.
const beforeHalf = new Date("2026-11-23T11:46:29Z");
const atHalf = new Date("2026-11-23T11:46:30Z");
const newYork = "America/New_York";
// ICU puts a space or a narrow no-break space before AM and PM, by its version.
function spaced(language: string, date: Date, options: TimeLabelOptions): string {
  return timeLabel(language, date, options).replaceAll(/\s/gu, " ");
}

describe("timeLabel", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("rounds to the nearest minute", () => {
    expect(timeLabel("en", beforeHalf, { timeZone: newYork, hour12: false })).toBe("06:46");
    expect(timeLabel("en", atHalf, { timeZone: newYork, hour12: false })).toBe("06:47");
  });

  it("reads a 24-hour clock in en, de and pl", () => {
    for (const language of ["en", "de", "pl"]) {
      expect(timeLabel(language, atHalf, { timeZone: newYork, hour12: false })).toBe("06:47");
    }
  });

  it("reads a 12-hour clock in en, de and pl", () => {
    for (const language of ["en", "de", "pl"]) {
      expect(spaced(language, atHalf, { timeZone: newYork, hour12: true })).toBe("6:47 AM");
    }
  });

  it("reads midnight as 00 on a 24-hour clock and 12 on a 12-hour one", () => {
    const midnight = new Date("2026-11-23T05:00:00Z");

    expect(timeLabel("pl", midnight, { timeZone: newYork, hour12: false })).toBe("00:00");
    expect(spaced("en", midnight, { timeZone: newYork, hour12: true })).toBe("12:00 AM");
  });

  it("reads the clock of the zone it is given, not the device's", () => {
    const instant = new Date("2026-11-23T06:00:00Z");

    expect(timeLabel("de", instant, { timeZone: "Europe/Warsaw", hour12: false })).toBe("07:00");
    expect(timeLabel("de", instant, { timeZone: "Asia/Kathmandu", hour12: false })).toBe("11:45");
    expect(timeLabel("de", instant, { timeZone: "Pacific/Kiritimati", hour12: false })).toBe(
      "20:00",
    );
  });

  it("skips the hour the clocks go forward", () => {
    // 8 March 2026: New York goes from 02:00 EST to 03:00 EDT, at 07:00 UTC.
    const lastWinterMinute = new Date("2026-03-08T06:59:29Z");
    const roundsIntoSummer = new Date("2026-03-08T06:59:30Z");

    expect(timeLabel("en", lastWinterMinute, { timeZone: newYork, hour12: false })).toBe("01:59");
    expect(timeLabel("en", roundsIntoSummer, { timeZone: newYork, hour12: false })).toBe("03:00");
  });

  it("reads the hour the clocks go back twice", () => {
    // 1 November 2026: New York goes from 02:00 EDT back to 01:00 EST, at 06:00 UTC.
    const summer = new Date("2026-11-01T05:30:00Z");
    const winter = new Date("2026-11-01T06:30:00Z");

    expect(timeLabel("pl", summer, { timeZone: newYork, hour12: false })).toBe("01:30");
    expect(timeLabel("pl", winter, { timeZone: newYork, hour12: false })).toBe("01:30");
  });

  it("follows the device's hour cycle when the app passes none", () => {
    const resolvedOptions = vi.spyOn(Intl.DateTimeFormat.prototype, "resolvedOptions");
    const device = new Intl.DateTimeFormat(undefined, { hour: "numeric" }).resolvedOptions();

    resolvedOptions.mockReturnValue({ ...device, hour12: false });
    expect(timeLabel("en", atHalf, { timeZone: newYork })).toBe("06:47");

    resolvedOptions.mockReturnValue({ ...device, hour12: true });
    expect(spaced("pl", atHalf, { timeZone: newYork })).toBe("6:47 AM");
  });

  it("throws a RangeError for an invalid date or time zone", () => {
    expect(() => timeLabel("en", new Date(""), { timeZone: newYork })).toThrow(RangeError);
    expect(() => timeLabel("en", atHalf, { timeZone: "Mars/Olympus" })).toThrow(RangeError);
  });
});

describe("deviceHourCycle", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("reads the hour cycle timeLabel follows when the app passes none", () => {
    const resolvedOptions = vi.spyOn(Intl.DateTimeFormat.prototype, "resolvedOptions");
    const device = new Intl.DateTimeFormat(undefined, { hour: "numeric" }).resolvedOptions();

    resolvedOptions.mockReturnValue({ ...device, hour12: false });
    expect(deviceHourCycle()).toBe("h23");
    expect(timeLabel("en", atHalf, { timeZone: newYork })).toBe("06:47");

    resolvedOptions.mockReturnValue({ ...device, hour12: true });
    expect(deviceHourCycle()).toBe("h12");
    expect(spaced("en", atHalf, { timeZone: newYork })).toBe("6:47 AM");
  });

  it("reads a 24-hour clock when the engine reports no hour12", () => {
    const resolvedOptions = vi.spyOn(Intl.DateTimeFormat.prototype, "resolvedOptions");
    const { hour12: _hour12, ...withoutHour12 } = new Intl.DateTimeFormat(undefined, {
      hour: "numeric",
    }).resolvedOptions();

    resolvedOptions.mockReturnValue(withoutHour12);
    expect(deviceHourCycle()).toBe("h23");
  });
});
