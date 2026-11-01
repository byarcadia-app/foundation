import { describe, expect, it } from "vite-plus/test";

import {
  dayMonthLabel,
  dayMonthYearLabel,
  fullDateLabel,
  monthLabel,
  monthYearLabel,
  sentenceCase,
} from "#src/index.ts";

const sunday = new Date(2026, 10, 1, 9, 0);

describe("fullDateLabel", () => {
  it("names the weekday, the day and the month", () => {
    expect(fullDateLabel("en", sunday)).toBe("Sunday, November 1");
    expect(fullDateLabel("pl", sunday)).toBe("niedziela, 1 listopada");
  });
});

describe("dayMonthLabel", () => {
  it("names the day and the month, with no weekday", () => {
    expect(dayMonthLabel("en", sunday)).toBe("November 1");
    expect(dayMonthLabel("pl", sunday)).toBe("1 listopada");
  });
});

describe("dayMonthYearLabel", () => {
  it("names the day, the month and the year", () => {
    expect(dayMonthYearLabel("en", sunday)).toBe("November 1, 2026");
    expect(dayMonthYearLabel("pl", sunday)).toBe("1 listopada 2026");
  });
});

describe("monthLabel", () => {
  const now = new Date(2026, 10, 15);

  it("names the month alone inside the current year", () => {
    expect(monthLabel("en", new Date(2026, 0, 31), now)).toBe("January");
    expect(monthLabel("pl", new Date(2026, 0, 31), now)).toBe("styczeń");
  });

  it("adds the year outside it", () => {
    expect(monthLabel("en", new Date(2025, 10, 1), now)).toBe("November 2025");
    expect(monthLabel("pl", new Date(2025, 10, 1), now)).toBe("listopad 2025");
  });
});

describe("monthYearLabel", () => {
  it("names the month with its year, also inside the current one", () => {
    expect(monthYearLabel("en", sunday)).toBe("November 2026");
    expect(monthYearLabel("pl", sunday)).toBe("listopad 2026");
  });
});

describe("sentenceCase", () => {
  it("capitalises the first letter by the language's rules", () => {
    expect(sentenceCase("listopad 2025", "pl")).toBe("Listopad 2025");
    expect(sentenceCase("istanbul", "tr")).toBe("İstanbul");
    expect(sentenceCase("istanbul", "en")).toBe("Istanbul");
  });

  it("leaves an empty label empty", () => {
    expect(sentenceCase("", "pl")).toBe("");
  });
});
