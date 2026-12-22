import { describe, expect, it } from "vite-plus/test";

import { relativeDayLabel } from "#src/index.ts";

const english = { today: "Today", yesterday: "Yesterday" };

describe("relativeDayLabel", () => {
  it("reads today and yesterday by midnight, not 24 hours", () => {
    const now = new Date(2026, 10, 1, 0, 1);

    expect(relativeDayLabel("en", new Date(2026, 10, 1, 0, 0), english, now)).toBe("Today");
    expect(relativeDayLabel("en", new Date(2026, 9, 31, 23, 59), english, now)).toBe("Yesterday");
  });

  it("counts a day of 23 or 25 hours as one day", () => {
    // Europe/Warsaw moves its clocks forward on 29 March 2026 and back on 25 October 2026.
    const spring = new Date(2026, 2, 30, 0, 30);
    const autumn = new Date(2026, 9, 26, 0, 30);

    expect(relativeDayLabel("en", new Date(2026, 2, 29, 0, 30), english, spring)).toBe("Yesterday");
    expect(relativeDayLabel("en", new Date(2026, 9, 25, 0, 30), english, autumn)).toBe("Yesterday");
  });

  it("reads more than 24 hours inside a 25-hour day as today", () => {
    const now = new Date(2026, 9, 25, 23, 59);

    expect(relativeDayLabel("en", new Date(2026, 9, 25, 0, 30), english, now)).toBe("Today");
  });

  it("reads a later day as today", () => {
    const now = new Date(2026, 10, 1, 12, 0);

    expect(relativeDayLabel("en", new Date(2026, 10, 3, 9, 0), english, now)).toBe("Today");
  });

  describe("on Sunday 1 November 2026", () => {
    const now = new Date(2026, 10, 1, 12, 0);
    const polish = { today: "Dzisiaj", yesterday: "Wczoraj" };

    it("names the weekday inside the last week, capitalised", () => {
      expect(relativeDayLabel("en", new Date(2026, 9, 30), english, now)).toBe("Friday");
      expect(relativeDayLabel("pl", new Date(2026, 9, 30), polish, now)).toBe("Piątek");
      expect(relativeDayLabel("pl", new Date(2026, 9, 26), polish, now)).toBe("Poniedziałek");
    });

    it("names the day and month from a week back", () => {
      expect(relativeDayLabel("en", new Date(2026, 9, 25), english, now)).toBe("October 25");
      expect(relativeDayLabel("pl", new Date(2026, 9, 25), polish, now)).toBe("25 października");
    });

    it("adds the year outside the current one", () => {
      expect(relativeDayLabel("en", new Date(2025, 11, 20), english, now)).toBe(
        "December 20, 2025",
      );
      expect(relativeDayLabel("pl", new Date(2025, 11, 20), polish, now)).toBe("20 grudnia 2025");
    });
  });

  describe("with a weekday as Intl names it and a later day as its date", () => {
    const now = new Date(2026, 11, 18, 12, 0);
    const pl = { today: "dziś", yesterday: "wczoraj" };
    const en = { today: "today", yesterday: "yesterday" };
    const options = { now, weekdayCase: "intl", laterDay: "date" } as const;

    it.each([
      [new Date(2026, 11, 18, 0, 5), "dziś", "today"],
      [new Date(2026, 11, 17, 23, 55), "wczoraj", "yesterday"],
      [new Date(2026, 11, 15, 9, 0), "wtorek", "Tuesday"],
      [new Date(2026, 11, 11, 9, 0), "11 grudnia", "December 11"],
      [new Date(2025, 11, 11, 9, 0), "11 grudnia 2025", "December 11, 2025"],
      [new Date(2026, 11, 19, 9, 0), "19 grudnia", "December 19"],
    ])("reads %s", (date, inPolish, inEnglish) => {
      expect(relativeDayLabel("pl", date, pl, options)).toBe(inPolish);
      expect(relativeDayLabel("en", date, en, options)).toBe(inEnglish);
    });

    it.each([
      [new Date(2026, 11, 18, 0, 5), "dziś", "today"],
      [new Date(2026, 11, 17, 23, 55), "wczoraj", "yesterday"],
      [new Date(2026, 11, 15, 9, 0), "Wtorek", "Tuesday"],
      [new Date(2026, 11, 11, 9, 0), "11 grudnia", "December 11"],
      [new Date(2025, 11, 11, 9, 0), "11 grudnia 2025", "December 11, 2025"],
      [new Date(2026, 11, 19, 9, 0), "dziś", "today"],
    ])("reads %s by default, with now as a Date or in the options", (date, inPolish, inEnglish) => {
      for (const given of [now, { now }]) {
        expect(relativeDayLabel("pl", date, pl, given)).toBe(inPolish);
        expect(relativeDayLabel("en", date, en, given)).toBe(inEnglish);
      }
    });

    it("reads the next day, just past midnight, as its date with its year", () => {
      const newYearsEve = new Date(2026, 11, 31, 23, 59);

      expect(
        relativeDayLabel("en", new Date(2027, 0, 1, 0, 1), en, {
          now: newYearsEve,
          laterDay: "date",
        }),
      ).toBe("January 1, 2027");
    });
  });
});
