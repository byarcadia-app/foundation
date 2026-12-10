import { describe, expect, it } from "vite-plus/test";

import { dayOfSegment, daySegment } from "#src/index.ts";

describe("daySegment", () => {
  it("writes the day as YYYY-MM-DD, padded", () => {
    expect(daySegment(new Date(2026, 0, 5))).toBe("2026-01-05");
    expect(daySegment(new Date(2026, 10, 30, 23, 59))).toBe("2026-11-30");
  });

  it("writes a day in a DST change", () => {
    expect(daySegment(new Date(2026, 2, 29, 0, 30))).toBe("2026-03-29");
    expect(daySegment(new Date(2026, 9, 25, 23, 30))).toBe("2026-10-25");
    expect(daySegment(new Date(2026, 2, 8, 12))).toBe("2026-03-08");
    expect(daySegment(new Date(2026, 10, 1, 12))).toBe("2026-11-01");
  });
});

describe("dayOfSegment", () => {
  it("reads YYYY-MM-DD back as that day at local midnight", () => {
    expect(dayOfSegment("2026-01-05")).toEqual(new Date(2026, 0, 5));
    expect(dayOfSegment("2028-02-29")).toEqual(new Date(2028, 1, 29));
  });

  it("reads back every segment daySegment writes, across DST changes", () => {
    for (const day of [
      new Date(2026, 2, 29),
      new Date(2026, 9, 25),
      new Date(2026, 2, 8),
      new Date(2026, 10, 1),
      new Date(2026, 11, 31),
    ]) {
      expect(dayOfSegment(daySegment(day))).toEqual(day);
    }
  });

  it("reads a month or a day out of range as null", () => {
    for (const segment of ["2026-13-01", "2026-00-10", "2026-01-00", "2026-01-32"]) {
      expect(dayOfSegment(segment), segment).toBeNull();
    }
  });

  it("reads a day that does not exist as null", () => {
    for (const segment of ["2026-02-30", "2026-02-29", "2026-04-31", "2025-02-29"]) {
      expect(dayOfSegment(segment), segment).toBeNull();
    }
  });

  it("reads anything else as null", () => {
    for (const segment of [
      "",
      "2026-11",
      "2026-1-1",
      "26-11-01",
      "2026-11-01T00:00",
      " 2026-11-01",
      "abcd-ef-gh",
    ]) {
      expect(dayOfSegment(segment), segment).toBeNull();
    }
  });
});
