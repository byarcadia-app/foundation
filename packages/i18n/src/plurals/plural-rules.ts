/** CLDR's operands of a count: `i`, its integer digits, and `v`, how many fraction digits it shows. */
export type PluralOperands = {
  readonly i: number;
  readonly v: number;
};

/** How a language counts cardinals: the categories it has, and which one a count takes. */
export type PluralRule = {
  readonly categories: readonly Intl.LDMLPluralRule[];
  readonly select: (operands: PluralOperands) => Intl.LDMLPluralRule;
};

/** English: one for a bare 1, other for every other count. German and Dutch count the same. */
export const englishPluralRule: PluralRule = {
  categories: ["one", "other"],
  select: ({ i, v }) => (i === 1 && v === 0 ? "one" : "other"),
};

/** Polish: one, few for 2–4 outside the teens, many for the other integers, other for a fraction. */
export const polishPluralRule: PluralRule = {
  categories: ["one", "few", "many", "other"],
  select({ i, v }) {
    if (v !== 0) {
      return "other";
    }
    if (i === 1) {
      return "one";
    }
    const lastDigit = i % 10;
    const lastTwo = i % 100;
    const isTeen = lastTwo >= 12 && lastTwo <= 14;
    return lastDigit >= 2 && lastDigit <= 4 && !isTeen ? "few" : "many";
  },
};

/** A whole number of millions, which French and Spanish count as `many`: as in "un million de jours". */
const isMillions = ({ i, v }: PluralOperands): boolean => v === 0 && i !== 0 && i % 1_000_000 === 0;

/** French: one for integer digits 0 or 1, fractions included, many for whole millions, else other. */
export const frenchPluralRule: PluralRule = {
  categories: ["one", "many", "other"],
  select(operands) {
    if (operands.i === 0 || operands.i === 1) {
      return "one";
    }
    return isMillions(operands) ? "many" : "other";
  },
};

/** Spanish: one for a bare 1, many for whole millions, other for every other count. */
export const spanishPluralRule: PluralRule = {
  categories: ["one", "many", "other"],
  select(operands) {
    if (operands.i === 1 && operands.v === 0) {
      return "one";
    }
    return isMillions(operands) ? "many" : "other";
  },
};

/** Dutch: one for a bare 1, other for every other count, as English counts. */
export const dutchPluralRule: PluralRule = englishPluralRule;

/** An ordinal counts with the one category every language has. */
const ordinalRule: PluralRule = {
  categories: ["other"],
  select: () => "other",
};

/** `Intl.PluralRules` from the app's table; a language outside it counts as English does. */
function createPluralRulesShim(table: ReadonlyMap<string, PluralRule>) {
  return class PluralRulesShim {
    readonly locale: string;
    readonly type: Intl.PluralRuleType;
    readonly rule: PluralRule;

    /** One locale, as i18next passes it: a list of fallbacks has no reader here. */
    constructor(locale = "en", options?: { readonly type?: Intl.PluralRuleType }) {
      const [language = ""] = locale.toLowerCase().split(/[-_]/);
      this.locale = locale;
      this.type = options?.type ?? "cardinal";
      this.rule =
        this.type === "ordinal" ? ordinalRule : (table.get(language) ?? englishPluralRule);
    }

    select(count: number): Intl.LDMLPluralRule {
      if (!Number.isFinite(count)) {
        return "other";
      }
      const [, fraction = ""] = String(Math.abs(count)).split(".");
      return this.rule.select({ i: Math.trunc(Math.abs(count)), v: fraction.length });
    }

    /** A fresh array each call: i18next sorts the categories in place. */
    resolvedOptions() {
      return {
        locale: this.locale,
        type: this.type,
        pluralCategories: [...this.rule.categories],
      };
    }
  };
}

const sortedCategories = (categories: readonly string[]): string =>
  [...categories].sort().join(" ");

/** Whether the engine names, for each language of the table, the categories of its rule. */
function engineCounts(table: ReadonlyMap<string, PluralRule>): boolean {
  try {
    return [...table].every(
      ([language, rule]) =>
        sortedCategories(new Intl.PluralRules(language).resolvedOptions().pluralCategories) ===
        sortedCategories(rule.categories),
    );
  } catch {
    return false;
  }
}

/** Puts the shim in place of an engine's `Intl.PluralRules` that is absent or names other categories. */
export function installPluralRules(table: ReadonlyMap<string, PluralRule>): void {
  if (engineCounts(table)) {
    return;
  }
  Object.defineProperty(Intl, "PluralRules", {
    value: createPluralRulesShim(table),
    configurable: true,
    writable: true,
  });
}
