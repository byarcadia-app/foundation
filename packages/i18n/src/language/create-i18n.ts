import type { InitOptions, ResourceLanguage } from "i18next";

import { installPluralRules } from "#src/plurals/plural-rules.ts";
import type { PluralRule } from "#src/plurals/plural-rules.ts";

/** A locale as `getLocales` from `expo-localization` reports it. */
export type DeviceLocale = {
  readonly languageCode: string | null;
  readonly regionCode?: string | null | undefined;
};

export type I18nConfig<Language extends string> = {
  /** The bundles, by a bare, lowercase language code, such as `pl`; each key is a supported language. */
  resources: Record<Language, ResourceLanguage>;
  /** The language of a device whose own is not supported, and of a key a bundle lacks. */
  fallbackLanguage: NoInfer<Language>;
  /** How each supported language counts, where the engine cannot. */
  pluralRules: Record<NoInfer<Language>, PluralRule>;
  /** The device's locales, preferred first: `getLocales` from `expo-localization`. */
  getLocales: () => readonly DeviceLocale[];
};

export type I18n<Language extends string> = {
  /** Options for the app's own `i18next.init`, in the device's language; a fresh object each call. */
  initOptions: () => InitOptions;
  /**
   * The first language of the device's locales that the resources hold, as iOS picks the language of
   * native text; the fallback language when they hold none.
   */
  getDeviceLanguage: () => Language;
  /** The region code of the device's first locale, such as `"US"` or `"PL"`; `null` when it has none. */
  getDeviceRegion: () => string | null;
  /** Whether `code`, such as `i18n.language`, names a language the resources hold. */
  isSupportedLanguage: (code: string | null | undefined) => code is Language;
};

/** ISO 639's two- or three-letter code, as a device reports its language, without a region. */
const LANGUAGE_CODE = /^[a-z]{2,3}$/;

/**
 * Installs the plural rules where the engine has none or names other categories, so it runs before
 * the app's `init`: i18next builds each language's rule on first use and keeps it.
 */
export function createI18n<Language extends string>(config: I18nConfig<Language>): I18n<Language> {
  const { resources, fallbackLanguage, pluralRules, getLocales } = config;
  const languages = new Set<string>(Object.keys(resources));

  for (const language of languages) {
    if (!LANGUAGE_CODE.test(language)) {
      throw new Error(`"${language}" is not a bare, lowercase language code, such as "pl".`);
    }
  }

  installPluralRules(new Map<string, PluralRule>(Object.entries(pluralRules)));

  const isSupportedLanguage = (code: string | null | undefined): code is Language =>
    code !== null && code !== undefined && languages.has(code);

  const getDeviceLanguage = (): Language => {
    for (const locale of getLocales()) {
      const code = locale.languageCode?.toLowerCase();
      if (isSupportedLanguage(code)) {
        return code;
      }
    }
    return fallbackLanguage;
  };

  const getDeviceRegion = (): string | null => getLocales()[0]?.regionCode ?? null;

  return {
    initOptions: () => ({
      resources,
      lng: getDeviceLanguage(),
      fallbackLng: fallbackLanguage,
      // React escapes already; escaping twice shows an apostrophe as `&#39;`.
      interpolation: { escapeValue: false },
    }),
    getDeviceLanguage,
    getDeviceRegion,
    isSupportedLanguage,
  };
}
