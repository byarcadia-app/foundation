import { describe, expect, it } from "vite-plus/test";

import { deviceIn, resources } from "#test/app-i18n.ts";

import { createI18n, englishPluralRule, polishPluralRule } from "./index.ts";

function i18nOn(getLocales: () => { languageCode: string | null }[]) {
  return createI18n({
    resources,
    fallbackLanguage: "en",
    pluralRules: { en: englishPluralRule, pl: polishPluralRule },
    getLocales,
  });
}

describe("getDeviceLanguage", () => {
  it("lowercases the language code the device reports", () => {
    expect(i18nOn(deviceIn("PL")).getDeviceLanguage()).toBe("pl");
  });

  it("falls back on a device that reports no language code", () => {
    expect(i18nOn(deviceIn(null)).getDeviceLanguage()).toBe("en");
    expect(i18nOn(() => []).getDeviceLanguage()).toBe("en");
  });
});

describe("isSupportedLanguage", () => {
  it("accepts a language with a bundle and nothing else", () => {
    const { isSupportedLanguage } = i18nOn(deviceIn("en"));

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
