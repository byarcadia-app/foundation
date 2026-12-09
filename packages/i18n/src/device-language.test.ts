import { describe, expect, it } from "vite-plus/test";

import { appI18n, deviceIn, pluralRules, resources } from "#test/app-i18n.ts";

import { createI18n, englishPluralRule, polishPluralRule } from "./index.ts";

/** The language the app picks on a device whose languages are `languageCodes`, preferred first. */
function onDevice(...languageCodes: (string | null)[]): "en" | "pl" {
  return createI18n({
    resources,
    fallbackLanguage: "en",
    pluralRules,
    getLocales: () => languageCodes.map((languageCode) => ({ languageCode })),
  }).getDeviceLanguage();
}

describe("getDeviceLanguage", () => {
  it("lowercases the language code the device reports", () => {
    expect(appI18n("PL").getDeviceLanguage()).toBe("pl");
  });

  it("takes the first language of the device that the app speaks", () => {
    expect(onDevice("fr", "pl", "en")).toBe("pl");
    expect(onDevice(null, "PL")).toBe("pl");
  });

  it("falls back when the app speaks none of the device's languages", () => {
    expect(onDevice("fr")).toBe("en");
    expect(onDevice("fr", "de")).toBe("en");
  });

  it("falls back on a device that reports no language code", () => {
    expect(onDevice(null)).toBe("en");
    expect(onDevice()).toBe("en");
  });
});

describe("isSupportedLanguage", () => {
  it("accepts a language with a bundle and nothing else", () => {
    const { isSupportedLanguage } = appI18n("en");

    expect(isSupportedLanguage("pl")).toBe(true);
    expect(isSupportedLanguage("de")).toBe(false);
    expect(isSupportedLanguage("pl-PL")).toBe(false);
    expect(isSupportedLanguage(undefined)).toBe(false);
  });
});

describe("the resources", () => {
  it.each(["pl-PL", "PL", "pl_PL"])("refuse %s, which no device reports as its language", (key) => {
    expect(() =>
      createI18n({
        resources: { en: resources.en, [key]: resources.pl },
        fallbackLanguage: "en",
        pluralRules: { en: englishPluralRule, [key]: polishPluralRule },
        getLocales: deviceIn("en"),
      }),
    ).toThrow(`"${key}" is not a bare, lowercase language code`);
  });

  it("name the languages the fallback and the plural rules are typed by", () => {
    expect(() =>
      createI18n({
        resources,
        // @ts-expect-error: `de` has no bundle.
        fallbackLanguage: "de",
        // @ts-expect-error: `pl` has no plural rule.
        pluralRules: { en: englishPluralRule },
        getLocales: deviceIn("en"),
      }),
    ).not.toThrow();
  });
});
