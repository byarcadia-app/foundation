import { describe, expect, it } from "vite-plus/test";

import { durationChangeLabel, durationLabel } from "#src/index.ts";

const nineTwelve = 9 * 3600 + 12 * 60;
const minusTwoFortyFive = -(2 * 60 + 45);

describe("durationLabel", () => {
  it("writes hours and minutes in en, de and pl", () => {
    expect(durationLabel("en", nineTwelve)).toBe("9 h 12 m");
    expect(durationLabel("de", nineTwelve)).toBe("9 Std. 12 Min.");
    expect(durationLabel("pl", nineTwelve)).toBe("9 godz. 12 min");
  });

  it("always shows the hours and two digits of minutes", () => {
    expect(durationLabel("en", 5 * 60)).toBe("0 h 05 m");
    expect(durationLabel("en", 0)).toBe("0 h 00 m");
    expect(durationLabel("en", 24 * 3600)).toBe("24 h 00 m");
  });

  it("rounds to the nearest minute", () => {
    expect(durationLabel("en", nineTwelve + 29)).toBe("9 h 12 m");
    expect(durationLabel("en", nineTwelve + 30)).toBe("9 h 13 m");
    expect(durationLabel("en", 59 * 60 + 30)).toBe("1 h 00 m");
  });

  it("speaks the units in words, with each language's plural forms", () => {
    expect(durationLabel("en", nineTwelve, "spoken")).toBe("9 hours 12 minutes");
    expect(durationLabel("en", 3600 + 60, "spoken")).toBe("1 hour 1 minute");
    expect(durationLabel("de", nineTwelve, "spoken")).toBe("9 Stunden 12 Minuten");
    expect(durationLabel("de", 3600 + 60, "spoken")).toBe("1 Stunde 1 Minute");
    expect(durationLabel("pl", nineTwelve, "spoken")).toBe("9 godzin 12 minut");
    expect(durationLabel("pl", 3600 + 60, "spoken")).toBe("1 godzina 1 minuta");
    expect(durationLabel("pl", 2 * 3600 + 22 * 60, "spoken")).toBe("2 godziny 22 minuty");
    expect(durationLabel("pl", 12 * 3600 + 14 * 60, "spoken")).toBe("12 godzin 14 minut");
  });

  it("speaks only the units it counts", () => {
    expect(durationLabel("en", 24 * 3600, "spoken")).toBe("24 hours");
    expect(durationLabel("pl", 5 * 60, "spoken")).toBe("5 minut");
    expect(durationLabel("pl", 0, "spoken")).toBe("0 minut");
  });

  it("reads a region's language as the language, and any other in English", () => {
    expect(durationLabel("pl-PL", nineTwelve)).toBe("9 godz. 12 min");
    expect(durationLabel("de_AT", nineTwelve)).toBe("9 Std. 12 Min.");
    expect(durationLabel("fr", nineTwelve)).toBe("9 h 12 m");
  });

  it("throws a RangeError for a negative or non-finite duration", () => {
    expect(() => durationLabel("en", -1)).toThrow(RangeError);
    expect(() => durationLabel("en", Number.NaN)).toThrow(RangeError);
    expect(() => durationLabel("en", Number.POSITIVE_INFINITY)).toThrow(RangeError);
  });
});

describe("durationChangeLabel", () => {
  it("writes a long change in en, de and pl", () => {
    expect(durationChangeLabel("en", minusTwoFortyFive, "long")).toBe("−2 min 45 s");
    expect(durationChangeLabel("de", minusTwoFortyFive, "long")).toBe("−2 Min. 45 Sek.");
    expect(durationChangeLabel("pl", minusTwoFortyFive, "long")).toBe("−2 min 45 sek.");
  });

  it("writes a short change in en, de and pl", () => {
    expect(durationChangeLabel("en", minusTwoFortyFive, "short")).toBe("−2m 45s");
    expect(durationChangeLabel("de", minusTwoFortyFive, "short")).toBe("−2 min 45 s");
    expect(durationChangeLabel("pl", minusTwoFortyFive, "short")).toBe("−2 min 45 s");
  });

  it("signs a longer duration with a plus and no change with none", () => {
    expect(durationChangeLabel("en", 165, "long")).toBe("+2 min 45 s");
    expect(durationChangeLabel("en", 0, "long")).toBe("0 s");
    expect(durationChangeLabel("en", 0, "short")).toBe("0s");
    expect(durationChangeLabel("en", -0.4, "short")).toBe("0s");
  });

  it("leads with the largest unit and gives each one after it two digits", () => {
    expect(durationChangeLabel("en", -45, "long")).toBe("−45 s");
    expect(durationChangeLabel("en", -125, "short")).toBe("−2m 05s");
    expect(durationChangeLabel("en", 120, "long")).toBe("+2 min 00 s");
    expect(durationChangeLabel("en", 3600 + 2 * 60 + 45, "long")).toBe("+1 h 02 min 45 s");
    expect(durationChangeLabel("de", 3600 + 2 * 60 + 45, "long")).toBe("+1 Std. 02 Min. 45 Sek.");
    expect(durationChangeLabel("pl", 3600, "short")).toBe("+1 h 00 min 00 s");
  });

  it("rounds to the nearest second, away from zero at a half", () => {
    expect(durationChangeLabel("en", -164.5, "short")).toBe("−2m 45s");
    expect(durationChangeLabel("en", 164.4, "short")).toBe("+2m 44s");
  });

  it("speaks a change with its sign and each language's plural forms", () => {
    expect(durationChangeLabel("en", minusTwoFortyFive, "spoken")).toBe(
      "minus 2 minutes 45 seconds",
    );
    expect(durationChangeLabel("de", 61, "spoken")).toBe("plus 1 Minute 1 Sekunde");
    expect(durationChangeLabel("pl", minusTwoFortyFive, "spoken")).toBe("minus 2 minuty 45 sekund");
    expect(durationChangeLabel("pl", 60 + 23, "spoken")).toBe("plus 1 minuta 23 sekundy");
    expect(durationChangeLabel("pl", 3600 + 13, "spoken")).toBe("plus 1 godzina 13 sekund");
    expect(durationChangeLabel("pl", 0, "spoken")).toBe("0 sekund");
  });

  it("throws a RangeError for a non-finite change", () => {
    expect(() => durationChangeLabel("en", Number.NaN, "long")).toThrow(RangeError);
  });
});
