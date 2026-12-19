import { describe, expect, it } from "vite-plus/test";

import { appI18n, initI18next } from "#test/app-i18n.ts";

describe("initOptions", () => {
  it("translates in the device's language", async () => {
    const i18n = await initI18next(appI18n("pl"));

    expect(i18n.language).toBe("pl");
    expect(i18n.t("greeting")).toBe("Cześć");
  });

  it("starts in the fallback language on a device whose language has no bundle", async () => {
    const i18n = await initI18next(appI18n("de"));

    expect(i18n.language).toBe("en");
    expect(i18n.t("greeting")).toBe("Hello");
  });

  it("reads a key its bundle lacks from the fallback language's", async () => {
    const i18n = await initI18next(appI18n("pl"));

    expect(i18n.t("quote", { name: "Ola" })).toBe("Ola's entry");
  });

  it("leaves an interpolated value unescaped, for React to escape once", async () => {
    const i18n = await initI18next(appI18n("en"));

    expect(i18n.t("quote", { name: "O'Brien & Co" })).toBe("O'Brien & Co's entry");
  });
});
