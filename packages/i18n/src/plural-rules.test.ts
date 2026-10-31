import { afterEach, describe, expect, it } from "vite-plus/test";

import { deviceIn, initI18next, resources } from "#test/app-i18n.ts";
import {
  englishOnlyPluralRules,
  NodePluralRules,
  removePluralRules,
  restorePluralRules,
} from "#test/engine.ts";

import { createI18n, englishPluralRule, polishPluralRule } from "./index.ts";

const pluralRules = { en: englishPluralRule, pl: polishPluralRule };

afterEach(() => {
  restorePluralRules();
});

async function cyclesIn(languageCode: string, counts: readonly number[]): Promise<string[]> {
  const { initOptions } = createI18n({
    resources,
    fallbackLanguage: "en",
    pluralRules,
    getLocales: deviceIn(languageCode),
  });
  const i18n = await initI18next(initOptions());
  return counts.map((count) => i18n.t("cycle", { count }));
}

describe("on an engine without Intl.PluralRules", () => {
  it("counts Polish in its four forms", async () => {
    removePluralRules();

    expect(await cyclesIn("pl", [1, 3, 5, 12, 22, 1.5])).toEqual([
      "1 cykl",
      "3 cykle",
      "5 cykli",
      "12 cykli",
      "22 cykle",
      "1.5 cyklu",
    ]);
  });

  // Every count a screen can show, whole millions, fractions, and values `select` must survive.
  const COUNTS = [
    ...Array.from({ length: 20_001 }, (_, index) => index),
    999_999,
    1_000_000,
    1_000_001,
    1_500_000,
    2_000_000,
    5_000_000,
    0.5,
    1.2,
    1.5,
    2.5,
    12.5,
    22.4,
    100.01,
    -1,
    -2,
    -5,
    Number.NaN,
    Number.POSITIVE_INFINITY,
  ];

  it.each(["en", "pl"])("counts %s as Node's Intl.PluralRules does", (language) => {
    removePluralRules();
    createI18n({ resources, fallbackLanguage: "en", pluralRules, getLocales: deviceIn("pl") });
    const shim = new Intl.PluralRules(language);
    const node = new NodePluralRules(language);

    expect([...shim.resolvedOptions().pluralCategories].sort()).toEqual(
      [...node.resolvedOptions().pluralCategories].sort(),
    );
    expect(COUNTS.filter((count) => shim.select(count) !== node.select(count))).toEqual([]);
  });

  it("reads a locale by its language, and counts one outside the table as English", () => {
    removePluralRules();
    createI18n({ resources, fallbackLanguage: "en", pluralRules, getLocales: deviceIn("pl") });

    expect(new Intl.PluralRules("pl-PL").select(3)).toBe("few");
    expect(new Intl.PluralRules("de").resolvedOptions().pluralCategories).toEqual(["one", "other"]);
    expect([1, 3].map((count) => new Intl.PluralRules("de").select(count))).toEqual([
      "one",
      "other",
    ]);
  });

  it("counts every ordinal as other", () => {
    removePluralRules();
    createI18n({ resources, fallbackLanguage: "en", pluralRules, getLocales: deviceIn("pl") });
    const ordinal = new Intl.PluralRules("en", { type: "ordinal" });

    expect([1, 2, 3].map((count) => ordinal.select(count))).toEqual(["other", "other", "other"]);
  });
});

describe("on an engine whose Intl.PluralRules counts every language as English", () => {
  it("counts Polish in its four forms", async () => {
    englishOnlyPluralRules();

    expect(await cyclesIn("pl", [1, 3, 5])).toEqual(["1 cykl", "3 cykle", "5 cykli"]);
  });
});

describe("on an engine whose Intl.PluralRules counts each language", () => {
  it("keeps the engine's own", () => {
    createI18n({ resources, fallbackLanguage: "en", pluralRules, getLocales: deviceIn("pl") });

    expect(Intl.PluralRules).toBe(NodePluralRules);
  });
});
