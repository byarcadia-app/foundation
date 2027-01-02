import { afterEach, describe, expect, it } from "vite-plus/test";

import {
  createI18n,
  dutchPluralRule,
  englishPluralRule,
  frenchPluralRule,
  polishPluralRule,
  spanishPluralRule,
} from "#src/index.ts";
import { appI18n, deviceIn, initI18next } from "#test/app-i18n.ts";
import {
  englishOnlyPluralRules,
  NodePluralRules,
  removePluralRules,
  restorePluralRules,
} from "#test/engine.ts";

afterEach(() => {
  restorePluralRules();
});

async function cyclesIn(languageCode: string, counts: readonly number[]): Promise<string[]> {
  const i18n = await initI18next(appI18n(languageCode));
  return counts.map((count) => i18n.t("cycle", { count }));
}

/** An app in every language the Package ships a rule for. */
const everyLanguage = {
  resources: {
    en: { translation: {} },
    pl: { translation: {} },
    fr: {
      translation: {
        cycle_one: "{{count}} cycle",
        cycle_many: "{{count}} de cycles",
        cycle_other: "{{count}} cycles",
      },
    },
    es: {
      translation: {
        cycle_one: "{{count}} ciclo",
        cycle_many: "{{count}} de ciclos",
        cycle_other: "{{count}} ciclos",
      },
    },
    nl: { translation: {} },
  },
  fallbackLanguage: "en",
  pluralRules: {
    en: englishPluralRule,
    pl: polishPluralRule,
    fr: frenchPluralRule,
    es: spanishPluralRule,
    nl: dutchPluralRule,
  },
} as const;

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

  it.each([
    ["fr", ["0 cycle", "1 cycle", "1.5 cycle", "2 cycles", "1000000 de cycles"]],
    ["es", ["0 ciclos", "1 ciclo", "1.5 ciclos", "2 ciclos", "1000000 de ciclos"]],
  ])("counts %s in its three forms", async (language, expected) => {
    removePluralRules();
    const i18n = await initI18next(
      createI18n({ ...everyLanguage, getLocales: deviceIn(language) }),
    );

    expect([0, 1, 1.5, 2, 1_000_000].map((count) => i18n.t("cycle", { count }))).toEqual(expected);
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

  // `de` lies outside the table, so it counts by `englishPluralRule`.
  it.each(["en", "pl", "fr", "es", "nl", "de"])(
    "counts %s as Node's Intl.PluralRules does",
    (language) => {
      removePluralRules();
      createI18n({ ...everyLanguage, getLocales: deviceIn(language) });
      const shim = new Intl.PluralRules(language);
      const node = new NodePluralRules(language);

      expect([...shim.resolvedOptions().pluralCategories].sort()).toEqual(
        [...node.resolvedOptions().pluralCategories].sort(),
      );
      expect(COUNTS.filter((count) => shim.select(count) !== node.select(count))).toEqual([]);
    },
  );

  it("reads a locale by its language", () => {
    removePluralRules();
    appI18n("pl");

    expect(new Intl.PluralRules("pl-PL").select(3)).toBe("few");
  });

  it("counts every ordinal as other", () => {
    removePluralRules();
    appI18n("pl");
    const ordinal = new Intl.PluralRules("en", { type: "ordinal" });

    expect(ordinal.resolvedOptions().pluralCategories).toEqual(["other"]);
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
  it("keeps the engine's own", async () => {
    expect(await cyclesIn("pl", [1, 3, 5])).toEqual(["1 cykl", "3 cykle", "5 cykli"]);
    expect(Intl.PluralRules).toBe(NodePluralRules);
  });
});
