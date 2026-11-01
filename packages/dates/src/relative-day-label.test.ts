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
});
