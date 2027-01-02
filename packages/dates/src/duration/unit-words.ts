export type Unit = "hour" | "minute" | "second";

/**
 * The plural forms a count takes: CLDR's `one`, `few` and `many`, where `many` also stands for its
 * `other`. Only Polish spells `few` and `many` apart.
 */
type PluralCategory = "one" | "few" | "many";

/** How one language writes and speaks the units of a duration. */
export type UnitWords = {
  /** After each count of a written duration and a written change: `9 h 12 m`, `2 m 45 s`. */
  written: Record<Unit, string>;
  /** After each count of a long change: `2 min 45 s`. */
  long: Record<Unit, string>;
  /** After each count of a short duration or change, and whether a space parts them: `2m`, `2 min`. */
  short: { units: Record<Unit, string>; spaced: boolean };
  /** Each unit in words, by plural category. */
  spoken: Record<Unit, Record<PluralCategory, string>>;
  minus: string;
  plus: string;
  pluralCategory: (count: number) => PluralCategory;
};

function oneOrMany(count: number): PluralCategory {
  return count === 1 ? "one" : "many";
}

// CLDR's French integer rule: one for 0 and 1. Its `many`, for millions, spells like its `other`.
function frenchPluralCategory(count: number): PluralCategory {
  return count < 2 ? "one" : "many";
}

// CLDR's Polish integer rule: one for 1, few for 2–4 outside 12–14, many for the rest, 0 included.
function polishPluralCategory(count: number): PluralCategory {
  const lastDigit = count % 10;
  const lastTwo = count % 100;

  if (count === 1) {
    return "one";
  }
  if (lastDigit >= 2 && lastDigit <= 4 && (lastTwo < 12 || lastTwo > 14)) {
    return "few";
  }

  return "many";
}

const english: UnitWords = {
  written: { hour: "h", minute: "m", second: "s" },
  long: { hour: "h", minute: "min", second: "s" },
  short: { units: { hour: "h", minute: "m", second: "s" }, spaced: false },
  spoken: {
    hour: { one: "hour", few: "hours", many: "hours" },
    minute: { one: "minute", few: "minutes", many: "minutes" },
    second: { one: "second", few: "seconds", many: "seconds" },
  },
  minus: "minus",
  plus: "plus",
  pluralCategory: oneOrMany,
};

const german: UnitWords = {
  written: { hour: "Std.", minute: "Min.", second: "Sek." },
  long: { hour: "Std.", minute: "Min.", second: "Sek." },
  short: { units: { hour: "h", minute: "min", second: "s" }, spaced: true },
  spoken: {
    hour: { one: "Stunde", few: "Stunden", many: "Stunden" },
    minute: { one: "Minute", few: "Minuten", many: "Minuten" },
    second: { one: "Sekunde", few: "Sekunden", many: "Sekunden" },
  },
  minus: "minus",
  plus: "plus",
  pluralCategory: oneOrMany,
};

const polish: UnitWords = {
  written: { hour: "godz.", minute: "min", second: "sek." },
  long: { hour: "godz.", minute: "min", second: "sek." },
  short: { units: { hour: "h", minute: "min", second: "s" }, spaced: true },
  spoken: {
    hour: { one: "godzina", few: "godziny", many: "godzin" },
    minute: { one: "minuta", few: "minuty", many: "minut" },
    second: { one: "sekunda", few: "sekundy", many: "sekund" },
  },
  minus: "minus",
  plus: "plus",
  pluralCategory: polishPluralCategory,
};

const french: UnitWords = {
  written: { hour: "h", minute: "min", second: "s" },
  long: { hour: "h", minute: "min", second: "s" },
  short: { units: { hour: "h", minute: "min", second: "s" }, spaced: false },
  spoken: {
    hour: { one: "heure", few: "heures", many: "heures" },
    minute: { one: "minute", few: "minutes", many: "minutes" },
    second: { one: "seconde", few: "secondes", many: "secondes" },
  },
  minus: "moins",
  plus: "plus",
  pluralCategory: frenchPluralCategory,
};

const spanish: UnitWords = {
  written: { hour: "h", minute: "min", second: "s" },
  long: { hour: "h", minute: "min", second: "s" },
  short: { units: { hour: "h", minute: "min", second: "s" }, spaced: false },
  spoken: {
    hour: { one: "hora", few: "horas", many: "horas" },
    minute: { one: "minuto", few: "minutos", many: "minutos" },
    second: { one: "segundo", few: "segundos", many: "segundos" },
  },
  minus: "menos",
  plus: "más",
  pluralCategory: oneOrMany,
};

const dutch: UnitWords = {
  written: { hour: "uur", minute: "min", second: "sec" },
  long: { hour: "uur", minute: "min", second: "sec" },
  short: { units: { hour: "u", minute: "m", second: "s" }, spaced: true },
  spoken: {
    hour: { one: "uur", few: "uur", many: "uur" },
    minute: { one: "minuut", few: "minuten", many: "minuten" },
    second: { one: "seconde", few: "seconden", many: "seconden" },
  },
  minus: "min",
  plus: "plus",
  pluralCategory: oneOrMany,
};

// A Map, so that no tag finds a member of `Object.prototype`.
const languages = new Map([
  ["de", german],
  ["es", spanish],
  ["fr", french],
  ["nl", dutch],
  ["pl", polish],
]);

/** The words of `language` by its primary subtag, `pl-PL` as `pl`; English for any other. */
export function unitWords(language: string): UnitWords {
  const [primary = ""] = language.toLowerCase().split(/[-_]/u);

  return languages.get(primary) ?? english;
}

/** A count with its unit in words: `1 minuta`, `2 minuty`, `5 minut`. */
export function spokenCount(words: UnitWords, unit: Unit, count: number): string {
  return `${count} ${words.spoken[unit][words.pluralCategory(count)]}`;
}
