import { describe, expect, it } from "vite-plus/test";

import { durationChangeLabel, durationLabel } from "#src/index.ts";

// `~` stands for a no-break space (U+00A0), which a plain space would hide in a string literal.
function nbsp(text: string): string {
  return text.replaceAll("~", "\u00A0");
}

// Every kind of space read as a plain one, since ICU picks its own.
function plain(text: string): string {
  return text.replaceAll(/\s/gu, " ");
}

function cldrCount(
  language: string,
  unit: "hour" | "minute" | "second",
  unitDisplay: "long" | "short" | "narrow",
  count: number,
): string {
  return plain(new Intl.NumberFormat(language, { style: "unit", unit, unitDisplay }).format(count));
}

const languages = ["en", "de", "pl", "fr", "es", "nl"];

const nineTwelve = 9 * 3600 + 12 * 60;
const sevenFiftyTwo = 7 * 3600 + 52 * 60;
const minusTwoFortyFive = -(2 * 60 + 45);

describe("durationLabel", () => {
  it("writes hours and minutes in en, de and pl", () => {
    expect(durationLabel("en", nineTwelve)).toBe(nbsp("9~h 12~m"));
    expect(durationLabel("de", nineTwelve)).toBe(nbsp("9~Std. 12~Min."));
    expect(durationLabel("pl", nineTwelve)).toBe(nbsp("9~godz. 12~min"));
  });

  it("always shows the hours and two digits of minutes", () => {
    expect(durationLabel("en", 5 * 60)).toBe(nbsp("0~h 05~m"));
    expect(durationLabel("en", 0)).toBe(nbsp("0~h 00~m"));
    expect(durationLabel("en", 24 * 3600)).toBe(nbsp("24~h 00~m"));
  });

  it("leaves zero hours out of a trimmed duration in en, de and pl", () => {
    expect(durationLabel("en", 42 * 60, "trimmed")).toBe(nbsp("42~m"));
    expect(durationLabel("de", 42 * 60, "trimmed")).toBe(nbsp("42~Min."));
    expect(durationLabel("pl", 42 * 60, "trimmed")).toBe(nbsp("42~min"));
  });

  it("writes a trimmed duration of an hour or more as the written one", () => {
    for (const language of languages) {
      for (const seconds of [3600, nineTwelve, 9 * 3600 + 5 * 60, 24 * 3600]) {
        expect(durationLabel(language, seconds, "trimmed")).toBe(durationLabel(language, seconds));
      }
    }
  });

  it("gives minutes that lead a trimmed duration no second digit, and rounds before it trims", () => {
    expect(durationLabel("en", 5 * 60, "trimmed")).toBe(nbsp("5~m"));
    expect(durationLabel("en", 0, "trimmed")).toBe(nbsp("0~m"));
    expect(durationLabel("en", 59 * 60 + 29, "trimmed")).toBe(nbsp("59~m"));
    expect(durationLabel("en", 59 * 60 + 30, "trimmed")).toBe(nbsp("1~h 00~m"));
  });

  it("writes a short duration with its hours in en, de and pl", () => {
    expect(durationLabel("en", sevenFiftyTwo, "short")).toBe("7h 52m");
    expect(durationLabel("de", sevenFiftyTwo, "short")).toBe(nbsp("7~h 52~min"));
    expect(durationLabel("pl", sevenFiftyTwo, "short")).toBe(nbsp("7~h 52~min"));
    expect(durationLabel("en", 42 * 60, "short")).toBe("0h 42m");
    expect(durationLabel("de", 42 * 60, "short")).toBe(nbsp("0~h 42~min"));
    expect(durationLabel("pl", 42 * 60, "short")).toBe(nbsp("0~h 42~min"));
    expect(durationLabel("en", 0, "short")).toBe("0h 00m");
    expect(durationLabel("de", 0, "short")).toBe(nbsp("0~h 00~min"));
    expect(durationLabel("pl", 0, "short")).toBe(nbsp("0~h 00~min"));
  });

  it("leaves zero hours out of a short trimmed duration in en, de and pl", () => {
    expect(durationLabel("en", 42 * 60, "shortTrimmed")).toBe("42m");
    expect(durationLabel("de", 42 * 60, "shortTrimmed")).toBe(nbsp("42~min"));
    expect(durationLabel("pl", 42 * 60, "shortTrimmed")).toBe(nbsp("42~min"));
    expect(durationLabel("en", 5 * 60, "shortTrimmed")).toBe("5m");
    expect(durationLabel("en", 0, "shortTrimmed")).toBe("0m");
    expect(durationLabel("en", 59 * 60 + 30, "shortTrimmed")).toBe("1h 00m");
  });

  it("writes a short trimmed duration of an hour or more as the short one", () => {
    for (const language of languages) {
      for (const seconds of [3600, sevenFiftyTwo, 9 * 3600 + 5 * 60, 24 * 3600]) {
        expect(durationLabel(language, seconds, "shortTrimmed")).toBe(
          durationLabel(language, seconds, "short"),
        );
      }
    }
  });

  it("rounds to the nearest minute", () => {
    expect(durationLabel("en", nineTwelve + 29)).toBe(nbsp("9~h 12~m"));
    expect(durationLabel("en", nineTwelve + 30)).toBe(nbsp("9~h 13~m"));
    expect(durationLabel("en", 59 * 60 + 30)).toBe(nbsp("1~h 00~m"));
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
    expect(durationLabel("pl-PL", nineTwelve)).toBe(nbsp("9~godz. 12~min"));
    expect(durationLabel("de_AT", nineTwelve)).toBe(nbsp("9~Std. 12~Min."));
    expect(durationLabel("fr-CA", nineTwelve)).toBe(nbsp("9~h 12~min"));
    expect(durationLabel("es_MX", nineTwelve)).toBe(nbsp("9~h 12~min"));
    expect(durationLabel("NL-be", nineTwelve)).toBe(nbsp("9~uur 12~min"));
    expect(durationLabel("it", nineTwelve)).toBe(nbsp("9~h 12~m"));
    expect(durationLabel("constructor", nineTwelve)).toBe(nbsp("9~h 12~m"));
  });

  it("never parts a count and its unit, and wraps only between the parts", () => {
    for (const language of languages) {
      for (const style of ["written", "trimmed", "short", "shortTrimmed"] as const) {
        const label = durationLabel(language, nineTwelve, style);

        expect(label).not.toMatch(/\d [^\d]/);
        expect(label.split(" ")).toHaveLength(2);
      }
    }
  });

  it("throws a RangeError for a negative or non-finite duration", () => {
    expect(() => durationLabel("en", -1)).toThrow(RangeError);
    expect(() => durationLabel("en", Number.NaN)).toThrow(RangeError);
    expect(() => durationLabel("en", Number.POSITIVE_INFINITY)).toThrow(RangeError);
  });
});

describe("durationChangeLabel", () => {
  it("writes a long change in en, de and pl", () => {
    expect(durationChangeLabel("en", minusTwoFortyFive, "long")).toBe(nbsp("−2~min 45~s"));
    expect(durationChangeLabel("de", minusTwoFortyFive, "long")).toBe(nbsp("−2~Min. 45~Sek."));
    expect(durationChangeLabel("pl", minusTwoFortyFive, "long")).toBe(nbsp("−2~min 45~sek."));
  });

  it("writes a short change in en, de and pl", () => {
    expect(durationChangeLabel("en", minusTwoFortyFive, "short")).toBe("−2m 45s");
    expect(durationChangeLabel("de", minusTwoFortyFive, "short")).toBe(nbsp("−2~min 45~s"));
    expect(durationChangeLabel("pl", minusTwoFortyFive, "short")).toBe(nbsp("−2~min 45~s"));
  });

  it("writes a written change in en, de and pl", () => {
    expect(durationChangeLabel("en", 205, "written")).toBe(nbsp("+3~m 25~s"));
    expect(durationChangeLabel("de", 205, "written")).toBe(nbsp("+3~Min. 25~Sek."));
    expect(durationChangeLabel("pl", 205, "written")).toBe(nbsp("+3~min 25~sek."));
    expect(durationChangeLabel("en", minusTwoFortyFive, "written")).toBe(nbsp("−2~m 45~s"));
    expect(durationChangeLabel("en", 0, "written")).toBe(nbsp("0~s"));
  });

  it("writes a written change with the unit words of a written and a trimmed duration", () => {
    for (const language of languages) {
      const change = durationChangeLabel(language, nineTwelve, "written");

      for (const style of ["written", "trimmed"] as const) {
        expect(change.startsWith(`+${durationLabel(language, nineTwelve, style)} `)).toBe(true);
      }
    }
  });

  it("writes a short change with the unit words of a short and a short trimmed duration", () => {
    for (const language of languages) {
      const change = durationChangeLabel(language, nineTwelve, "short");

      for (const style of ["short", "shortTrimmed"] as const) {
        expect(change.startsWith(`+${durationLabel(language, nineTwelve, style)} `)).toBe(true);
      }
    }
  });

  it("signs a longer duration with a plus and no change with none", () => {
    expect(durationChangeLabel("en", 165, "long")).toBe(nbsp("+2~min 45~s"));
    expect(durationChangeLabel("en", 0, "long")).toBe(nbsp("0~s"));
    expect(durationChangeLabel("en", 0, "short")).toBe("0s");
    expect(durationChangeLabel("en", -0.4, "short")).toBe("0s");
  });

  it("leads with the largest unit and gives each one after it two digits", () => {
    expect(durationChangeLabel("en", -45, "long")).toBe(nbsp("−45~s"));
    expect(durationChangeLabel("en", -125, "short")).toBe("−2m 05s");
    expect(durationChangeLabel("en", 120, "long")).toBe(nbsp("+2~min 00~s"));
    expect(durationChangeLabel("en", 3600 + 2 * 60 + 45, "long")).toBe(nbsp("+1~h 02~min 45~s"));
    expect(durationChangeLabel("de", 3600 + 2 * 60 + 45, "long")).toBe(
      nbsp("+1~Std. 02~Min. 45~Sek."),
    );
    expect(durationChangeLabel("pl", 3600, "short")).toBe(nbsp("+1~h 00~min 00~s"));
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

  it("never parts a count and its unit, and wraps only between the parts", () => {
    for (const language of languages) {
      for (const style of ["written", "long", "short"] as const) {
        const label = durationChangeLabel(language, -(3600 + 2 * 60 + 45), style);

        expect(label).not.toMatch(/\d [^\d]/);
        expect(label.split(" ")).toHaveLength(3);
      }
    }
  });

  it("throws a RangeError for a non-finite change", () => {
    expect(() => durationChangeLabel("en", Number.NaN, "long")).toThrow(RangeError);
  });
});

describe.each([
  {
    language: "fr",
    written: ["9~h 12~min", "42~min", "−2~min 45~s"],
    long: "+1~h 02~min 45~s",
    short: ["7h 52min", "42min", "−2min 45s"],
    singular: ["1 heure 1 minute", "plus 1 heure 1 minute 1 seconde"],
    plural: ["2 heures 2 minutes", "moins 2 heures 2 minutes 2 secondes"],
    zero: ["0 minute", "0 seconde"],
  },
  {
    language: "es",
    written: ["9~h 12~min", "42~min", "−2~min 45~s"],
    long: "+1~h 02~min 45~s",
    short: ["7h 52min", "42min", "−2min 45s"],
    singular: ["1 hora 1 minuto", "más 1 hora 1 minuto 1 segundo"],
    plural: ["2 horas 2 minutos", "menos 2 horas 2 minutos 2 segundos"],
    zero: ["0 minutos", "0 segundos"],
  },
  {
    language: "nl",
    written: ["9~uur 12~min", "42~min", "−2~min 45~sec"],
    long: "+1~uur 02~min 45~sec",
    short: ["7~u 52~m", "42~m", "−2~m 45~s"],
    singular: ["1 uur 1 minuut", "plus 1 uur 1 minuut 1 seconde"],
    plural: ["2 uur 2 minuten", "min 2 uur 2 minuten 2 seconden"],
    zero: ["0 minuten", "0 seconden"],
  },
])("durations in $language", ({ language, written, long, short, singular, plural, zero }) => {
  it("writes a duration and a change in each notation, with the signs", () => {
    expect([
      durationLabel(language, nineTwelve),
      durationLabel(language, 42 * 60, "trimmed"),
      durationChangeLabel(language, minusTwoFortyFive, "written"),
    ]).toEqual(written.map(nbsp));
    expect(durationChangeLabel(language, 3600 + 2 * 60 + 45, "long")).toBe(nbsp(long));
    expect([
      durationLabel(language, sevenFiftyTwo, "short"),
      durationLabel(language, 42 * 60, "shortTrimmed"),
      durationChangeLabel(language, minusTwoFortyFive, "short"),
    ]).toEqual(short.map(nbsp));
  });

  it("speaks the singular, the plural and zero, with the signs", () => {
    expect([
      durationLabel(language, 3600 + 60, "spoken"),
      durationChangeLabel(language, 3600 + 60 + 1, "spoken"),
    ]).toEqual(singular);
    expect([
      durationLabel(language, 2 * 3600 + 2 * 60, "spoken"),
      durationChangeLabel(language, -(2 * 3600 + 2 * 60 + 2), "spoken"),
    ]).toEqual(plural);
    expect([
      durationLabel(language, 0, "spoken"),
      durationChangeLabel(language, 0, "spoken"),
    ]).toEqual(zero);
  });

  // CLDR holds the unit words, and Node's ICU reads them; it has no words for a spoken sign.
  it("spells every unit as CLDR does", () => {
    const parts = (unitDisplay: "long" | "short" | "narrow", counts: [number, number, number?]) => {
      const [hours, minutes, seconds] = counts;
      const spelled = [
        cldrCount(language, "hour", unitDisplay, hours),
        cldrCount(language, "minute", unitDisplay, minutes),
      ];

      if (seconds !== undefined) {
        spelled.push(cldrCount(language, "second", unitDisplay, seconds));
      }

      return spelled.join(" ");
    };
    const seconds = nineTwelve + 45;

    for (const style of ["written", "long"] as const) {
      expect(plain(durationChangeLabel(language, seconds, style))).toBe(
        `+${parts("short", [9, 12, 45])}`,
      );
    }
    expect(plain(durationChangeLabel(language, seconds, "short"))).toBe(
      `+${parts("narrow", [9, 12, 45])}`,
    );

    for (const count of [0, 1, 2, 5, 21]) {
      expect(durationLabel(language, count * 60, "spoken")).toBe(
        cldrCount(language, "minute", "long", count),
      );
    }
    for (const count of [1, 2]) {
      expect(durationLabel(language, count * 3660, "spoken")).toBe(parts("long", [count, count]));
      expect(durationChangeLabel(language, count, "spoken").split(" ").slice(1).join(" ")).toBe(
        cldrCount(language, "second", "long", count),
      );
    }
  });
});
