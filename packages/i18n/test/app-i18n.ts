import { createInstance } from "i18next";
import type { i18n, InitOptions } from "i18next";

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

/** `getLocales` from `expo-localization` on a device whose first language is `languageCode`. */
export function deviceIn(languageCode: string | null): () => { languageCode: string | null }[] {
  return () => [{ languageCode }, { languageCode: "en" }];
}

/** What the app's `init` does with the options, on an instance of its own. */
export async function initI18next(options: InitOptions): Promise<i18n> {
  const instance = createInstance();
  await instance.init(options);
  return instance;
}
