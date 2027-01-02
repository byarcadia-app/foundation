import "zod/mini";
/** What a promise says: where the data stays, that it never leaves, who gets it, what a report holds. */
type Claim = "stays" | "leaves" | "gets" | "report";
/** A language the phrases are written in. */
type Language = "en" | "de" | "pl" | "fr" | "es" | "nl";
/** The languages the phrases are written in. */
export declare const LANGUAGES: readonly Language[];
/** A sentence that promises what the phone, a report or a vendor does with a person's data. */
type PrivacyPromise = {
  /** The sentence, without soft hyphens, tags, bullets and markdown marks. */
  sentence: string;
  claim: Claim;
  language: Language;
  /** An example of a wording an app can hold, in the sentence's language. */
  holds: string;
};
/**
 * The privacy promises in `text` that no app can hold, one per sentence. A line break ends a
 * sentence. Without `language`, `text` is held to the phrases of every language.
 */
export declare function privacyPromises(text: string, language?: Language): PrivacyPromise[];
/** One text, and where it stands in its file. */
type Text = {
  /** The dotted key of a value, or the heading a markdown text stands under. */
  key: string;
  text: string;
  /** The line a markdown text starts on, from 1. */
  line?: number;
};
/** What a JSON file or a dictionary of texts holds. */
type Values = string | number | boolean | null | readonly Values[] | {
  readonly [key: string]: Values;
};
/** Every string in `value`, a parsed JSON file or a dictionary, under its dotted key. */
export declare function textsOf(value: Values): Text[];
/** Every paragraph, heading, list item and table cell of `markdown`, its wrapped lines joined. */
export declare function textsOfMarkdown(markdown: string): Text[];
export type { Claim, Language, PrivacyPromise, Text, Values };