// "We do not receive your payment details" holds: Apple takes the payment, and the app's own code
// never has them. The whole sentence has to say that and no more, beside Apple as the one that takes
// the payment: a longer sentence can put notes under the same "never", and is held to the phrases.

import type { Language } from "./phrases.ts";

const listOf = (item: string, joint: string): string => `${item}(?:(?:${joint}) ${item})*`;

function en(): string {
  const verbs = listOf("(?:receives?|gets?|sees?|stores?|have access to)", ",| or| and| nor");
  const kind = listOf("(?:payment|billing|bank|(?:credit |debit )?card)", " or| and");
  const details = `${kind} (?:details|data|information|numbers?)`;
  const object = listOf(`(?:(?:any of )?your |the |any )?${details}`, ",| or| and| nor");
  const maker = "(?:we|the developers?)";
  const never = "(?:(?:do|does) not|don't|doesn't|never|cannot|can't|can never)(?: ever)?";
  return `${maker} (?:also )?${never} ${verbs} ${object}`;
}

function de(): string {
  const verbs = listOf(
    "(?:erhalten|erhält|bekommen|bekommt|sehen|sieht|speichern|speichert)",
    ",| und| oder",
  );
  const details =
    "(?:zahlungs(?:daten|informationen|angaben|details)|(?:kredit)?karten(?:daten|nummern?|informationen)|bankdaten)";
  const one = `(?:(?:deine|ihre|die) )?${details}`;
  const object = listOf(one, ",| und| oder");
  const never = "(?:nie|niemals|nicht)";
  const negated = [
    `${never} ${object}`,
    `keine ${listOf(details, ",| und| oder")}`,
    `weder ${one}(?: noch ${one})+`,
    `${object} ${never}`,
  ].join("|");
  return `(?:wir|der entwickler|die entwicklerin) ${verbs} (?:${negated})`;
}

function pl(): string {
  const joint = "(?:,| ani| i)(?: nie)?";
  const we = listOf("(?:dostajemy|otrzymujemy|widzimy|przechowujemy|zapisujemy)", joint);
  const maker = listOf("(?:dostaje|otrzymuje|widzi|przechowuje|zapisuje)", joint);
  const yours = "(?:(?:twojej|twojego) )?";
  const card = `${yours}karty(?: (?:płatniczej|kredytowej))?`;
  const details = `(?:danych (?:${yours}płatniczych|${card}|o płatności(?:ach)?)|numer(?:u|ów) ${card})`;
  const object = listOf(`(?:(?:żadnych|twoich) )?${details}`, ",| ani| i| lub| oraz");
  return `(?:(?:my )?(?:nigdy )?nie ${we}|deweloper (?:nigdy )?nie ${maker}) ${object}`;
}

type Sentence = { clause: string; apple: string; before: string; after: string };

const SENTENCES: Record<Language, Sentence> = {
  en: {
    clause: en(),
    apple: "apple (?:handles|processes) (?:the |your |all )?payments?",
    before: ", (?:and|so) ",
    after: "(?:;|, (?:since|because|so)) ",
  },
  de: {
    clause: de(),
    apple:
      "apple (?:(?:wickelt|verarbeitet) (?:die |alle )?zahlung(?:en)?(?: ab)?|(?:die |alle )?zahlung(?:en)? abwickelt)",
    before: ", (?:und|also) ",
    after: "(?:;|, (?:denn|weil|da)) ",
  },
  pl: {
    clause: pl(),
    apple: "(?:płatnoś(?:ć|ci) obsługuje apple|apple obsługuje płatnoś(?:ć|ci))",
    before: ", (?:a|więc) ",
    after: "(?:;|, (?:bo|ponieważ|gdyż)) ",
  },
};

const PATTERNS = Object.values(SENTENCES).map(
  ({ clause, apple, before, after }) =>
    new RegExp(`^(?:${apple}${before})?${clause}(?:${after}${apple})?[.!?…]*$`, "iu"),
);

/** Whether `sentence` says that the maker gets no payment details, and says nothing else. */
export function saysNoPaymentDetails(sentence: string): boolean {
  return PATTERNS.some((pattern) => pattern.test(sentence));
}
