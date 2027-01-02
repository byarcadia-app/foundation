import { createInstance } from "i18next";
import type { i18n } from "i18next";

import { createI18n, englishPluralRule, polishPluralRule } from "#src/index.ts";
import type { DeviceLocale, I18n } from "#src/index.ts";

/** An app's bundles: Polish counts in four forms, English in two. */
export const resources = {
  en: {
    translation: {
      greeting: "Hello",
      quote: "{{name}}'s entry",
      cycle_one: "{{count}} cycle",
      cycle_other: "{{count}} cycles",
    },
  },
  pl: {
    translation: {
      greeting: "Cześć",
      cycle_one: "{{count}} cykl",
      cycle_few: "{{count}} cykle",
      cycle_many: "{{count}} cykli",
      cycle_other: "{{count}} cyklu",
    },
  },
};

export const pluralRules = { en: englishPluralRule, pl: polishPluralRule };

/** `getLocales` from `expo-localization` on a device whose first language is `languageCode`. */
export function deviceIn(languageCode: string | null): () => DeviceLocale[] {
  return () => [{ languageCode }, { languageCode: "en" }];
}

/** The app's `createI18n`, falling back to English, on a device in `languageCode`. */
export function appI18n(languageCode: string | null): I18n<"en" | "pl"> {
  return createI18n({
    resources,
    fallbackLanguage: "en",
    pluralRules,
    getLocales: deviceIn(languageCode),
  });
}

/** What the app's `init` does with the options, on an instance of its own. */
export async function initI18next({
  initOptions,
}: Pick<I18n<string>, "initOptions">): Promise<i18n> {
  const instance = createInstance();
  await instance.init(initOptions());
  return instance;
}
