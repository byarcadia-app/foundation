// The known wordings of a privacy promise an app cannot hold: it decides only what its own code
// sends, and iOS, an iPhone Backup and the SDKs do the rest. Every check reads them from here.

import { de } from "./languages/de.ts";
import { en } from "./languages/en.ts";
import { es } from "./languages/es.ts";
import { fr } from "./languages/fr.ts";
import { nl } from "./languages/nl.ts";
import { pl } from "./languages/pl.ts";
import { saysNoPaymentDetails } from "./payment.ts";

/** What a promise says: where the data stays, that it never leaves, who gets it, what a report holds. */
export type Claim = "stays" | "leaves" | "gets" | "report";

/** A language the phrases are written in. */
export type Language = "en" | "de" | "pl" | "fr" | "es" | "nl";

/** The languages the phrases are written in. */
export const LANGUAGES: readonly Language[] = ["en", "de", "pl", "fr", "es", "nl"];

/** The wordings of one language: the parts its phrases name, the phrases and what holds. */
export type Phrasebook = {
  parts: Record<string, string>;
  phrases: Record<Claim, string[]>;
  holds: Record<Claim, string>;
};

const BOOKS: Record<Language, Phrasebook> = { en, de, pl, fr, es, nl };

const SEPARATOR = "[\\s,]+";
const WORD = "[^\\s,.;:!?]+";

// In a phrase a space is a space or a comma, ` ..3 ` is up to three words, and `<name>` is a part.
function compile(phrase: string, language: Language): RegExp {
  const source = phrase
    .replaceAll(/<(\w+)>/g, (_, name: string) => {
      const part = BOOKS[language].parts[name];
      if (part === undefined) {
        throw new Error(`the ${language} phrases have no part <${name}>`);
      }
      return part;
    })
    .replaceAll(/ \.\.(\d+) /g, (_, most: string) => `(?: ${WORD}){0,${most}} `)
    .replaceAll(" ", SEPARATOR);
  return new RegExp(`(?<!\\p{L})(?:${source})(?!\\p{L})`, "iu");
}

type Phrase = { language: Language; claim: Claim; pattern: RegExp };

const CLAIMS: readonly Claim[] = ["stays", "leaves", "gets", "report"];

const COMPILED: readonly Phrase[] = LANGUAGES.flatMap((language) =>
  CLAIMS.flatMap((claim) =>
    BOOKS[language].phrases[claim].map((phrase) => ({
      language,
      claim,
      pattern: compile(phrase, language),
    })),
  ),
);

/** A sentence that promises what the phone, a report or a vendor does with a person's data. */
export type PrivacyPromise = {
  /** The sentence, without soft hyphens, tags, bullets and markdown marks. */
  sentence: string;
  claim: Claim;
  language: Language;
  /** An example of a wording an app can hold, in the sentence's language. */
  holds: string;
};

/** `text` without soft hyphens, tags, bullets and markdown marks, with straight apostrophes. */
export function plain(text: string): string {
  return text
    .replaceAll("\u00AD", "")
    .replaceAll(/[‘’]/g, "'")
    .replaceAll(/<\/?[a-z][^>]*>/gi, "")
    .replaceAll(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replaceAll(/\*\*|`|^\s*[-*+•]\s/g, "")
    .replaceAll(/\s+/g, " ")
    .trim();
}

/**
 * The privacy promises in `text` that no app can hold, one per sentence. A line break ends a
 * sentence. Without `language`, `text` is held to the phrases of every language.
 */
export function privacyPromises(text: string, language?: Language): PrivacyPromise[] {
  const phrases = COMPILED.filter(
    (phrase) => language === undefined || phrase.language === language,
  );
  return text
    .split("\n")
    .flatMap((line) => plain(line).split(/(?<=[.!?…]["”“»]?) /))
    .flatMap((sentence) => {
      const found = saysNoPaymentDetails(sentence)
        ? undefined
        : phrases.find(({ pattern }) => pattern.test(sentence));
      return found === undefined
        ? []
        : [
            {
              sentence,
              claim: found.claim,
              language: found.language,
              holds: BOOKS[found.language].holds[found.claim],
            },
          ];
    });
}
