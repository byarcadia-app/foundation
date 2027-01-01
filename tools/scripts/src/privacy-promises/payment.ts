// "We do not receive your payment details" holds: Apple takes the payment, and the app's own code
// never has them. Only a clause whose whole object is payment details is let through, and the rest
// of its sentence is held to the phrases, so notes named beside them are still found.

import type { Language } from "./phrases.ts";

const some = (item: string, joint: string): string => `${item}(?:(?:${joint}) ${item})*`;

// What may follow the object. Anything else could add to it, such as "or your notes".
const END = {
  en: `(?=[.!?…"”“»]*$|;|, (?:since|because|so) )`,
  de: `(?=[.!?…"”“»]*$|;|, (?:denn|weil|da) )`,
  pl: `(?=[.!?…"”“»]*$|;|, (?:bo|ponieważ|gdyż) )`,
};

function en(): string {
  const verbs = some("(?:receives?|gets?|sees?|stores?|have access to)", ",| or| and| nor");
  const kind = some("(?:payment|billing|bank|(?:credit |debit )?card)", " or| and");
  const details = `${kind} (?:details|data|information|numbers?)`;
  const object = some(`(?:(?:any of )?your |the |any )?${details}`, ",| or| and| nor");
  const maker = "(?:we|the developers?)";
  const never = "(?:(?:do|does) not|don't|doesn't|never|cannot|can't|can never)(?: ever)?";
  return `${maker} (?:also )?${never} ${verbs} ${object}`;
}

function de(): string {
  const verbs = some(
    "(?:erhalten|erhält|bekommen|bekommt|sehen|sieht|speichern|speichert)",
    ",| und| oder",
  );
  const details =
    "(?:zahlungs(?:daten|informationen|angaben|details)|(?:kredit)?karten(?:daten|nummern?|informationen)|bankdaten)";
  const one = `(?:(?:deine|ihre|die) )?${details}`;
  const object = some(one, ",| und| oder");
  const never = "(?:nie|niemals|nicht)";
  const negated = [
    `${never} ${object}`,
    `keine ${some(details, ",| und| oder")}`,
    `weder ${one}(?: noch ${one})+`,
    `${object} ${never}`,
  ].join("|");
  return `(?:wir|der entwickler|die entwicklerin) ${verbs} (?:${negated})`;
}

function pl(): string {
  const verbs = some(
    "(?:dostajemy|otrzymujemy|widzimy|przechowujemy|zapisujemy|dostaje|otrzymuje|widzi)",
    "(?:,| ani| i)(?: nie)?",
  );
  const yours = "(?:(?:twojej|twojego) )?";
  const card = `${yours}karty(?: (?:płatniczej|kredytowej))?`;
  const details = `(?:danych (?:${yours}płatniczych|${card}|o płatności(?:ach)?)|numer(?:u|ów) ${card})`;
  const object = some(`(?:(?:żadnych|twoich) )?${details}`, ",| ani| i| lub| oraz");
  return `(?:deweloper )?(?:nigdy )?nie ${verbs} ${object}`;
}

const CLAUSES: Record<Language, RegExp> = {
  en: new RegExp(`(?<!\\p{L})${en()}${END.en}`, "giu"),
  de: new RegExp(`(?<!\\p{L})${de()}${END.de}`, "giu"),
  pl: new RegExp(`(?<!\\p{L})${pl()}${END.pl}`, "giu"),
};

/** `sentence` without the clauses that say the maker gets no payment details. */
export function withoutPaymentClauses(sentence: string, language: Language): string {
  return sentence.replace(CLAUSES[language], "");
}
