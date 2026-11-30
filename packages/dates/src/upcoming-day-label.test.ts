import { describe, expect, it } from "vite-plus/test";

import { upcomingDayLabel } from "#src/index.ts";

const english = { today: "today", tomorrow: "tomorrow" };
const polish = { today: "dziś", tomorrow: "jutro" };

describe("upcomingDayLabel", () => {
  describe("in the device's zone, on Sunday 29 November 2026", () => {
    const now = new Date(2026, 10, 29, 23, 59);

    it("reads today and tomorrow by midnight, not 24 hours", () => {
      expect(upcomingDayLabel("en", new Date(2026, 10, 29, 23, 59, 30), english, { now })).toBe(
        "today",
      );
      expect(upcomingDayLabel("en", new Date(2026, 10, 30, 0, 1), english, { now })).toBe(
        "tomorrow",
      );
      expect(upcomingDayLabel("pl", new Date(2026, 10, 30, 23, 59), polish, { now })).toBe("jutro");
    });

    it("reads an earlier day as today", () => {
      expect(upcomingDayLabel("en", new Date(2026, 10, 20, 9, 0), english, { now })).toBe("today");
    });

    it("names the day and month from two days ahead", () => {
      expect(upcomingDayLabel("en", new Date(2026, 11, 1), english, { now })).toBe("December 1");
      expect(upcomingDayLabel("pl", new Date(2026, 11, 3), polish, { now })).toBe("3 grudnia");
    });

    it("adds the year outside the current one", () => {
      expect(upcomingDayLabel("en", new Date(2027, 0, 2), english, { now })).toBe(
        "January 2, 2027",
      );
      expect(upcomingDayLabel("pl", new Date(2027, 0, 2), polish, { now })).toBe("2 stycznia 2027");
    });

    it("wraps only the date in labels.date", () => {
      const labels = { ...english, date: (date: string) => `on ${date}` };

      expect(upcomingDayLabel("en", new Date(2026, 11, 3), labels, { now })).toBe("on December 3");
      expect(upcomingDayLabel("en", new Date(2026, 10, 30), labels, { now })).toBe("tomorrow");
      expect(upcomingDayLabel("en", new Date(2026, 10, 29), labels, { now })).toBe("today");
    });

    it("lets a throw from labels.date reach the caller", () => {
      const labels = {
        ...english,
        date: (): string => {
          throw new Error("no copy");
        },
      };

      expect(() => upcomingDayLabel("en", new Date(2026, 11, 3), labels, { now })).toThrow(
        "no copy",
      );
    });

    it("counts a day of 25 hours as one day", () => {
      // Europe/Warsaw moves its clocks back on 25 October 2026.
      const autumn = new Date(2026, 9, 25, 0, 30);

      expect(upcomingDayLabel("en", new Date(2026, 9, 25, 23, 59), english, { now: autumn })).toBe(
        "today",
      );
      expect(upcomingDayLabel("en", new Date(2026, 9, 26, 0, 1), english, { now: autumn })).toBe(
        "tomorrow",
      );
    });

    it("defaults now to the time of the call", () => {
      expect(upcomingDayLabel("en", new Date(), english)).toBe("today");
    });
  });

  describe("in another zone than the device's", () => {
    // 20:00 on 29 November in Warsaw, 04:00 on 30 November in Tokyo.
    const now = new Date(Date.UTC(2026, 10, 29, 19, 0));
    const timeZone = "Asia/Tokyo";

    it("counts the days in that zone", () => {
      // 10:00 on 30 November in Warsaw, 18:00 in Tokyo.
      const date = new Date(Date.UTC(2026, 10, 30, 9, 0));

      expect(upcomingDayLabel("en", date, english, { now })).toBe("tomorrow");
      expect(upcomingDayLabel("en", date, english, { now, timeZone })).toBe("today");
    });

    it("writes the date in that zone", () => {
      // 17:00 on 2 December in Warsaw, 01:00 on 3 December in Tokyo.
      const date = new Date(Date.UTC(2026, 11, 2, 16, 0));

      expect(upcomingDayLabel("en", date, english, { now })).toBe("December 2");
      expect(upcomingDayLabel("en", date, english, { now, timeZone })).toBe("December 3");
    });

    it("reads the current year in that zone", () => {
      // 17:00 on 31 December 2026 in Warsaw, 01:00 on 1 January 2027 in Tokyo.
      const newYear = new Date(Date.UTC(2026, 11, 31, 16, 0));
      const date = new Date(Date.UTC(2027, 0, 5, 3, 0));

      expect(upcomingDayLabel("en", date, english, { now: newYear })).toBe("January 5, 2027");
      expect(upcomingDayLabel("en", date, english, { now: newYear, timeZone })).toBe("January 5");
    });

    it("counts a day of 23 or 25 hours in that zone as one day", () => {
      // America/New_York moves its clocks forward on 8 March 2026 and back on 1 November 2026.
      const newYork = "America/New_York";
      // 00:30 EDT and 23:30 EST on 1 November: 24 hours apart, one day.
      const autumnNow = new Date(Date.UTC(2026, 10, 1, 4, 30));
      const autumnDate = new Date(Date.UTC(2026, 10, 2, 4, 30));
      // 00:30 EST and 23:30 EDT on 8 March: 22 hours apart, one day.
      const shortNow = new Date(Date.UTC(2026, 2, 8, 5, 30));
      const shortDate = new Date(Date.UTC(2026, 2, 9, 3, 30));
      // 23:30 EST on 7 March and 00:10 EDT on 9 March: under 24 hours apart, two days.
      const springNow = new Date(Date.UTC(2026, 2, 8, 4, 30));
      const springDate = new Date(Date.UTC(2026, 2, 9, 4, 10));

      expect(
        upcomingDayLabel("en", autumnDate, english, { now: autumnNow, timeZone: newYork }),
      ).toBe("today");
      expect(upcomingDayLabel("en", shortDate, english, { now: shortNow, timeZone: newYork })).toBe(
        "today",
      );
      expect(
        upcomingDayLabel("en", springDate, english, { now: springNow, timeZone: newYork }),
      ).toBe("March 9");
    });

    it("throws a RangeError for a zone Intl does not know", () => {
      expect(() => upcomingDayLabel("en", now, english, { now, timeZone: "Mars/Olympus" })).toThrow(
        RangeError,
      );
    });
  });
});
