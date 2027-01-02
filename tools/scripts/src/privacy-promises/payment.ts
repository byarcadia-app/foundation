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

// French negates around the verb: "ne recevons jamais", "ne voyons ni ne conservons".
function frNever(verbs: string): string {
  const first = `(?:ne |n')${verbs}`;
  const next = `(?:(?:,| ni| et| ou) (?:(?:ne |n'))?${verbs})`;
  const access = "(?:n'avons|n'a) (?:jamais|pas) accès à";
  return `(?:${first} (?:jamais|pas)${next}*|${first} ni (?:ne |n')${verbs}|${access})`;
}

function fr(): string {
  const we = "(?:recevons|voyons|obtenons|enregistrons|conservons|stockons)";
  const maker = "(?:reçoit|voit|obtient|enregistre|conserve|stocke)";
  const card = "carte(?: (?:bancaire|de crédit))?";
  const details = `(?:(?:données|informations|coordonnées) (?:de (?:paiement|facturation|(?:votre )?${card})|bancaires)|numéros? de (?:votre )?${card})`;
  const object = listOf(`(?:(?:vos|votre|les|la|le) )?${details}`, ",| ni| et| ou");
  return `(?:nous ${frNever(we)}|le développeur ${frNever(maker)}) ${object}`;
}

function es(): string {
  const joint = " ni| y| o";
  const we = listOf(
    "(?:recibimos|vemos|obtenemos|guardamos|almacenamos|conservamos|tenemos acceso a)",
    joint,
  );
  const maker = listOf("(?:recibe|ve|obtiene|guarda|almacena|conserva|tiene acceso a)", joint);
  const card = "tarjeta(?: de (?:crédito|débito))?";
  const details = `(?:(?:datos|información) (?:de (?:pago|facturación|(?:(?:tu|su|la) )?${card})|bancari[oa]s?)|números? de (?:(?:tu|su) )?${card})`;
  const object = listOf(`(?:(?:tus|tu|sus|su|los|la|el) )?${details}`, ",| ni| y| o");
  const never = "(?:no|nunca|jamás)";
  return `(?:(?:nosotros )?${never} ${we}|(?:el desarrollador|la desarrolladora) ${never} ${maker}) ${object}`;
}

function nl(): string {
  const joint = ",| en| of";
  const verbs = listOf(
    "(?:ontvangen|ontvangt|krijgen|krijgt|zien|ziet|bewaren|bewaart)(?: te zien)?",
    joint,
  );
  const details =
    "(?:(?:betaal|betalings)(?:gegevens|informatie)|(?:credit)?(?:kaart|card)(?:gegevens|nummers?|informatie)|bankgegevens)";
  const one = `(?:(?:je|jouw|uw|de) )?${details}`;
  const object = listOf(one, joint);
  const never = "(?:nooit|niet)";
  const negated = [
    `${never} ${object}`,
    `geen ${listOf(details, joint)}`,
    `noch ${one}(?: noch ${one})+`,
    `${object} ${never}(?: te zien)?`,
  ].join("|");
  const access = `(?:hebben|heeft) (?:nooit|geen) toegang tot ${object}`;
  const maker = "(?:wij|we|de ontwikkelaar)";
  // Dutch puts the verb first after "dus": "dus ontvangen we".
  return `(?:${maker} (?:${verbs} (?:${negated})(?: te zien)?|${access})|${verbs} ${maker} (?:${negated})(?: te zien)?|${object} ${verbs} ${maker} ${never})`;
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
  fr: {
    clause: fr(),
    apple:
      "(?:apple (?:gère|traite) (?:le |les |tous les )paiements?|le paiement (?:est géré|est traité|passe) par apple|apple s'en charge)",
    before: "(?:, (?:(?:et|donc) )?| ?: )",
    // French puts a space before a semicolon.
    after: "(?: ?[;:] |, (?:car |puisque |puisqu'|parce que |parce qu')?)",
  },
  es: {
    clause: es(),
    apple:
      "(?:apple (?:gestiona|procesa) (?:el |los |todos los )pagos?|apple se encarga (?:del pago|de los pagos)|el pago lo (?:gestiona|procesa) apple)",
    before: ", (?:y|así que) ",
    after: "(?:;|, (?:porque|ya que|pues)) ",
  },
  nl: {
    clause: nl(),
    apple:
      "(?:de betaling(?:en)? (?:loopt|lopen|gaat|gaan|verloopt|verlopen) via apple|apple (?:(?:regelt|verwerkt) (?:de |alle )?betaling(?:en)?|handelt (?:de |alle )?betaling(?:en)? af|(?:de |alle )?betaling(?:en)? (?:regelt|verwerkt|afhandelt)))",
    before: "(?:, (?:en|dus)|;) ",
    after: "(?:;|, (?:want|omdat|aangezien)) ",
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
