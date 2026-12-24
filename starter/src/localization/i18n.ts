import {
  createI18n,
  englishPluralRule,
  polishPluralRule,
  type HasPluralForms,
  type SameKeys,
} from "@byarcadia-app/i18n";
import { getLocales } from "expo-localization";
import { use as addPlugin } from "i18next";
import { initReactI18next } from "react-i18next";

import de from "./de/translation.json";
import en from "./en/translation.json";
import pl from "./pl/translation.json";

export const { initOptions, getDeviceLanguage, isSupportedLanguage } = createI18n({
  resources: {
    en: { translation: en },
    de: { translation: de },
    pl: { translation: pl },
  },
  fallbackLanguage: "en",
  pluralRules: { en: englishPluralRule, de: englishPluralRule, pl: polishPluralRule },
  getLocales,
});

type MustBeTrue<T extends true> = T;

// A bundle that lacks a key of English, or holds one English lacks, fails the typecheck.
export type BundlesMatchEnglish = [
  MustBeTrue<SameKeys<typeof en, typeof de>>,
  MustBeTrue<SameKeys<typeof en, typeof pl>>,
  MustBeTrue<HasPluralForms<typeof en, typeof de, "one" | "other">>,
  MustBeTrue<HasPluralForms<typeof en, typeof pl, "one" | "few" | "many" | "other">>,
];

void addPlugin(initReactI18next).init(initOptions());
