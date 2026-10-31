import { describe, expect, it } from "vite-plus/test";

import { deviceIn, initI18next, resources } from "#test/app-i18n.ts";

import { createI18n, englishPluralRule, polishPluralRule } from "./index.ts";

const pluralRules = { en: englishPluralRule, pl: polishPluralRule };

describe("initOptions", () => {
  it("translates in the device's language", async () => {
    const { initOptions } = createI18n({
      resources,
      fallbackLanguage: "en",
      pluralRules,
      getLocales: deviceIn("pl"),
    });

    const i18n = await initI18next(initOptions());

    expect(i18n.language).toBe("pl");
    expect(i18n.t("greeting")).toBe("Cześć");
  });

  it("starts in the fallback language on a device whose language has no bundle", async () => {
    const { initOptions } = createI18n({
      resources,
      fallbackLanguage: "en",
      pluralRules,
      getLocales: deviceIn("de"),
    });

    const i18n = await initI18next(initOptions());

    expect(i18n.language).toBe("en");
    expect(i18n.t("greeting")).toBe("Hello");
  });

  it("reads a key its bundle lacks from the fallback language's", async () => {
    const { initOptions } = createI18n({
      resources,
      fallbackLanguage: "en",
      pluralRules,
      getLocales: deviceIn("pl"),
    });

    const i18n = await initI18next(initOptions());

    expect(i18n.t("quote", { name: "Ola" })).toBe("Ola's entry");
  });

  it("leaves an interpolated value unescaped, for React to escape once", async () => {
    const { initOptions } = createI18n({
      resources,
      fallbackLanguage: "en",
      pluralRules,
      getLocales: deviceIn("en"),
    });

    const i18n = await initI18next(initOptions());

    expect(i18n.t("quote", { name: "O'Brien & Co" })).toBe("O'Brien & Co's entry");
  });
});
