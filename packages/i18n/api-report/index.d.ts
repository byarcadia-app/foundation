import { InitOptions, ResourceLanguage } from "i18next";
//#region src/plural-rules.d.ts
/** CLDR's operands of a count: `i`, its integer digits, and `v`, how many fraction digits it shows. */
type PluralOperands = {
  readonly i: number;
  readonly v: number;
};
/** How a language counts cardinals: the categories it has, and which one a count takes. */
type PluralRule = {
  readonly categories: readonly Intl.LDMLPluralRule[];
  readonly select: (operands: PluralOperands) => Intl.LDMLPluralRule;
};
/** English: one for a bare 1, other for every other count. German and Dutch count the same. */
export declare const englishPluralRule: PluralRule;
/** Polish: one, few for 2–4 outside the teens, many for the other integers, other for a fraction. */
export declare const polishPluralRule: PluralRule;
//#endregion
//#region src/create-i18n.d.ts
/** A locale as `getLocales` from `expo-localization` reports it. */
type DeviceLocale = {
  readonly languageCode: string | null;
};
type I18nConfig<Language extends string> = {
  /** The bundles, by a bare, lowercase language code, such as `pl`; each key is a supported language. */
  resources: Record<Language, ResourceLanguage>;
  /** The language of a device whose own is not supported, and of a key a bundle lacks. */
  fallbackLanguage: NoInfer<Language>;
  /** How each supported language counts, where the engine cannot. */
  pluralRules: Record<NoInfer<Language>, PluralRule>;
  /** The device's locales, preferred first: `getLocales` from `expo-localization`. */
  getLocales: () => readonly DeviceLocale[];
};
type I18n<Language extends string> = {
  /** Options for the app's own `i18next.init`, in the device's language; a fresh object each call. */
  initOptions: () => InitOptions;
  /** The first locale's language when it is supported, the fallback language otherwise. */
  getDeviceLanguage: () => Language;
  /** Whether `code`, such as `i18n.language`, names a language the resources hold. */
  isSupportedLanguage: (code: string | null | undefined) => code is Language;
};
/**
 * Installs the plural rules where the engine has none or names other categories, so it runs before
 * the app's `init`: i18next builds each language's rule on first use and keeps it.
 */
export declare function createI18n<Language extends string>(config: I18nConfig<Language>): I18n<Language>;
//#endregion
export type { DeviceLocale, I18n, I18nConfig, PluralOperands, PluralRule };