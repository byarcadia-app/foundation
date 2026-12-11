/** The plural categories i18next appends to a key, such as `items_few`. */
export type PluralSuffix = "zero" | "one" | "two" | "few" | "many" | "other";

type StripPlural<K extends string> = K extends `${infer Base}_${PluralSuffix}` ? Base : K;

type BaseKeys<T, Prefix extends string = ""> = {
  [K in keyof T & string]: T[K] extends string
    ? `${Prefix}${StripPlural<K>}`
    : BaseKeys<T[K], `${Prefix}${K}.`>;
}[keyof T & string];

type FullKeys<T, Prefix extends string = ""> = {
  [K in keyof T & string]: T[K] extends string ? `${Prefix}${K}` : FullKeys<T[K], `${Prefix}${K}.`>;
}[keyof T & string];

// i18next requires `_other` on every plural key, so it marks the plural bases.
type PluralBases<T> =
  FullKeys<T> extends infer K ? (K extends `${infer Base}_other` ? Base : never) : never;

type Equal<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;

/** `true` when both bundles hold the same dotted keys, plural suffixes aside; `false` otherwise. */
export type SameKeys<A, B> = Equal<BaseKeys<A>, BaseKeys<B>>;

/** `true` when the bundle holds every listed plural form of each plural key of the source. */
export type HasPluralForms<Source, Bundle, Forms extends PluralSuffix> = [
  `${PluralBases<Source>}_${Forms}`,
] extends [FullKeys<Bundle>]
  ? true
  : false;
