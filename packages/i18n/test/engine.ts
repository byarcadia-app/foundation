/** Node's own `Intl.PluralRules`, full ICU: what the shim is held equal to. */
export const NodePluralRules: typeof Intl.PluralRules = Intl.PluralRules;

const nodeDescriptor = Object.getOwnPropertyDescriptor(Intl, "PluralRules");

/** An engine without `Intl.PluralRules`, as Hermes is. */
export function removePluralRules(): void {
  Object.defineProperty(Intl, "PluralRules", {
    value: undefined,
    configurable: true,
    writable: true,
  });
}

/** An engine whose `Intl.PluralRules` knows only English, as one without the locale's data does. */
export function englishOnlyPluralRules(): void {
  Object.defineProperty(Intl, "PluralRules", {
    value: class {
      readonly #native = new NodePluralRules("en");

      select(count: number): Intl.LDMLPluralRule {
        return this.#native.select(count);
      }

      resolvedOptions(): Intl.ResolvedPluralRulesOptions {
        return this.#native.resolvedOptions();
      }
    },
    configurable: true,
    writable: true,
  });
}

export function restorePluralRules(): void {
  if (nodeDescriptor !== undefined) {
    Object.defineProperty(Intl, "PluralRules", nodeDescriptor);
  }
}
