import { InitOptions, ResourceLanguage } from "i18next";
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
/** French: one for integer digits 0 or 1, fractions included, many for whole millions, else other. */
export declare const frenchPluralRule: PluralRule;
/** Spanish: one for a bare 1, many for whole millions, other for every other count. */
export declare const spanishPluralRule: PluralRule;
/** Dutch: one for a bare 1, other for every other count, as English counts. */
export declare const dutchPluralRule: PluralRule;
/** A locale as `getLocales` from `expo-localization` reports it. */
type DeviceLocale = {
  readonly languageCode: string | null;
  readonly regionCode?: string | null | undefined;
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
/**
 * Installs the plural rules where the engine has none or names other categories, so it runs before
 * the app's `init`: i18next builds each language's rule on first use and keeps it.
 */
export declare function createI18n<Language extends string>(config: I18nConfig<Language>): I18n<Language>;
/** The plural categories i18next appends to a key, such as `items_few`. */
type PluralSuffix = "zero" | "one" | "two" | "few" | "many" | "other";
type StripPlural<K extends string> = K extends `${infer Base}_${PluralSuffix}` ? Base : K;
type BaseKeys<T, Prefix extends string = ""> = { [K in keyof T & string]: T[K] extends string ? `${Prefix}${StripPlural<K>}` : BaseKeys<T[K], `${Prefix}${K}.`>; }[keyof T & string];
type FullKeys<T, Prefix extends string = ""> = { [K in keyof T & string]: T[K] extends string ? `${Prefix}${K}` : FullKeys<T[K], `${Prefix}${K}.`>; }[keyof T & string];
type PluralBases<T> = FullKeys<T> extends (infer K) ? (K extends `${infer Base}_other` ? Base : never) : never;
type Equal<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;
/** `true` when both bundles hold the same dotted keys, plural suffixes aside; `false` otherwise. */
type SameKeys<A, B> = Equal<BaseKeys<A>, BaseKeys<B>>;
/** `true` when the bundle holds every listed plural form of each plural key of the source. */
type HasPluralForms<Source, Bundle, Forms extends PluralSuffix> = [`${PluralBases<Source>}_${Forms}`] extends [FullKeys<Bundle>] ? true : false;
export type { DeviceLocale, HasPluralForms, I18n, I18nConfig, PluralOperands, PluralRule, PluralSuffix, SameKeys };