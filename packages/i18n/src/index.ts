export { createI18n } from "#src/language/create-i18n.ts";
export type { DeviceLocale, I18n, I18nConfig } from "#src/language/create-i18n.ts";

export {
  dutchPluralRule,
  englishPluralRule,
  frenchPluralRule,
  polishPluralRule,
  spanishPluralRule,
} from "#src/plurals/plural-rules.ts";
export type { PluralOperands, PluralRule } from "#src/plurals/plural-rules.ts";

export type { HasPluralForms, PluralSuffix, SameKeys } from "#src/bundles/bundle-types.ts";
