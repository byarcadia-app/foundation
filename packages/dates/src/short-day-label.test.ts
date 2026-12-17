import { afterEach, describe, expect, it, vi } from "vite-plus/test";

import { birthdayLabel, shortDayMonthLabel } from "#src/index.ts";

const now = new Date(2026, 11, 17, 9, 0);

describe("shortDayMonthLabel", () => {
  it("names the day and the short month inside the current year", () => {
    expect(shortDayMonthLabel("en", new Date(2026, 10, 1), { now })).toBe("Nov 1");
    expect(shortDayMonthLabel("pl", new Date(2026, 10, 1), { now })).toBe("1 lis");
  });

  it("adds the year outside the current one", () => {
    expect(shortDayMonthLabel("en", new Date(2025, 10, 1), { now })).toBe("Nov 1, 2025");
    expect(shortDayMonthLabel("en", new Date(2027, 0, 2), { now })).toBe("Jan 2, 2027");
  });

  it("leaves the year out when asked never to show it", () => {
    expect(shortDayMonthLabel("en", new Date(2025, 10, 1), { now, year: "never" })).toBe("Nov 1");
  });

  it("reads the current year from the time of the call by default", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 5, 1));

    expect(shortDayMonthLabel("en", new Date(2026, 10, 1))).toBe("Nov 1");
    expect(shortDayMonthLabel("en", new Date(2025, 10, 1))).toBe("Nov 1, 2025");
  });

  afterEach(() => {
    vi.useRealTimers();
  });
});

describe("birthdayLabel", () => {
  it("names the day and the month when the year is unknown", () => {
    expect(birthdayLabel("en", { month: 3, day: 4 })).toBe("Mar 4");
    expect(birthdayLabel("pl", { month: 3, day: 4 })).toBe("4 mar");
  });

  it("reads 29 February with no year", () => {
    expect(birthdayLabel("en", { month: 2, day: 29 })).toBe("Feb 29");
  });

  it("adds the year when it is known", () => {
    expect(birthdayLabel("en", { month: 3, day: 4, year: 1990 })).toBe("Mar 4, 1990");
  });

  it("moves no day in any time zone", () => {
    const zone = process.env.TZ;

    for (const tz of ["Pacific/Kiritimati", "Pacific/Pago_Pago"]) {
      process.env.TZ = tz;
      expect(birthdayLabel("en", { month: 1, day: 1, year: 1990 })).toBe("Jan 1, 1990");
    }

    if (zone === undefined) {
      delete process.env.TZ;
    } else {
      process.env.TZ = zone;
    }
  });
});
