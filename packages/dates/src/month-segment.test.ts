import { describe, expect, it } from "vite-plus/test";

import { monthOfSegment, monthSegment } from "#src/index.ts";

describe("monthSegment", () => {
  it("writes the month as YYYY-MM", () => {
    expect(monthSegment(new Date(2026, 10, 1))).toBe("2026-11");
    expect(monthSegment(new Date(2027, 0, 31, 23, 59))).toBe("2027-01");
  });
});

describe("monthOfSegment", () => {
  it("reads YYYY-MM back as the month's first day at midnight", () => {
    expect(monthOfSegment("2026-11")).toEqual(new Date(2026, 10, 1));
    expect(monthOfSegment("2027-01")).toEqual(new Date(2027, 0, 1));
  });

  it("reads back every segment monthSegment writes", () => {
    const month = new Date(2026, 8, 1);

    expect(monthOfSegment(monthSegment(month))).toEqual(month);
  });

  it("reads anything else as null", () => {
    for (const segment of [
      "",
      "2026-13",
      "2026-00",
      "2026-1",
      "26-11",
      "2026-11-01",
      " 2026-11",
      "abcd-ef",
    ]) {
      expect(monthOfSegment(segment), segment).toBeNull();
    }
  });
});
