import { describe, expect, it } from "vite-plus/test";

import {
  isSameDay,
  isSameMonth,
  sameDayMonthsBefore,
  shiftMonth,
  startOfWeek,
} from "#src/index.ts";

describe("isSameDay", () => {
  it("holds from midnight to midnight, not within 24 hours", () => {
    expect(isSameDay(new Date(2026, 10, 1, 0, 0), new Date(2026, 10, 1, 23, 59))).toBe(true);
    expect(isSameDay(new Date(2026, 9, 31, 23, 59), new Date(2026, 10, 1, 0, 1))).toBe(false);
  });
});

describe("startOfWeek", () => {
  it("is the Monday at midnight that opens the week", () => {
    expect(startOfWeek(new Date(2026, 9, 28, 15, 20))).toEqual(new Date(2026, 9, 26));
    expect(startOfWeek(new Date(2026, 9, 26, 0, 0))).toEqual(new Date(2026, 9, 26));
  });

  it("counts a Sunday as the week's last day", () => {
    expect(startOfWeek(new Date(2026, 10, 1, 23, 59))).toEqual(new Date(2026, 9, 26));
  });

  it("crosses into the previous month and year", () => {
    expect(startOfWeek(new Date(2027, 0, 1))).toEqual(new Date(2026, 11, 28));
  });
});

describe("isSameMonth", () => {
  it("holds within one calendar month of one year", () => {
    expect(isSameMonth(new Date(2026, 10, 1), new Date(2026, 10, 30, 23, 59))).toBe(true);
    expect(isSameMonth(new Date(2026, 9, 31, 23, 59), new Date(2026, 10, 1))).toBe(false);
    expect(isSameMonth(new Date(2025, 10, 15), new Date(2026, 10, 15))).toBe(false);
  });
});

describe("shiftMonth", () => {
  it("lands on the first day of the shifted month, at midnight", () => {
    expect(shiftMonth(new Date(2026, 9, 31, 18, 0), -1)).toEqual(new Date(2026, 8, 1));
    expect(shiftMonth(new Date(2026, 0, 31), 1)).toEqual(new Date(2026, 1, 1));
  });

  it("crosses a year either way", () => {
    expect(shiftMonth(new Date(2026, 11, 15), 1)).toEqual(new Date(2027, 0, 1));
    expect(shiftMonth(new Date(2026, 0, 15), -13)).toEqual(new Date(2024, 11, 1));
  });
});

describe("sameDayMonthsBefore", () => {
  it("is the same day of the month, months back, at midnight", () => {
    expect(sameDayMonthsBefore(new Date(2026, 10, 1, 18, 0), 1)).toEqual(new Date(2026, 9, 1));
    expect(sameDayMonthsBefore(new Date(2026, 10, 1), 12)).toEqual(new Date(2025, 10, 1));
  });

  it("clamps to the last day of a shorter month", () => {
    expect(sameDayMonthsBefore(new Date(2026, 2, 31), 1)).toEqual(new Date(2026, 1, 28));
    expect(sameDayMonthsBefore(new Date(2028, 2, 31), 1)).toEqual(new Date(2028, 1, 29));
    expect(sameDayMonthsBefore(new Date(2026, 6, 31), 1)).toEqual(new Date(2026, 5, 30));
  });
});
