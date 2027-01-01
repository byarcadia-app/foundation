/** What the app says of its texts for {@link softHyphenFaults}. */
type SoftHyphenOptions = {
  /**
   * The keys of the texts that are printed, exported, shared or saved, which hold no soft hyphen,
   * nor does a text they nest with `$t(key)`. A key covers the keys under it and its plural forms.
   */
  readonly offScreen: readonly string[];
  /** The keys whose words stay whole, such as a tab's label, which shrinks instead. */
  readonly whole?: readonly string[];
  /** The most letters a word may run without a soft hyphen; 11 by default. */
  readonly longest?: number;
};
/** One word of a bundle that breaks the rule of soft hyphens. */
type SoftHyphenFault = {
  /**
   * `"long-word"`: a stretch of a word on the screen is longer than the limit. `"soft-hyphen"`: a
   * text that leaves the screen holds one.
   */
  readonly fault: "long-word" | "soft-hyphen";
  /** The key of the text, dotted, such as `report.title`. */
  readonly key: string;
  /** The word, each soft hyphen spelled out as `\u00ad`, so that a test's output shows it. */
  readonly word: string;
};
/** What a key of a bundle holds: a text, a list or further keys, as a JSON file writes them. */
type BundleValue = string | number | boolean | null | readonly BundleValue[] | {
  readonly [key: string]: BundleValue;
};
/**
 * Each word of one language's bundle that breaks the rule of soft hyphens, for the app's tests to
 * hold to none. A word on the screen takes a soft hyphen where a stretch of it is longer than a line
 * holds at the largest text sizes, and a text that leaves the screen holds no soft hyphen.
 *
 * Throws on a listed key that no text of the bundle has: a list left behind by a renamed key would
 * otherwise check nothing.
 */
export declare function softHyphenFaults(bundle: Readonly<Record<string, BundleValue>>, { offScreen, whole, longest }: SoftHyphenOptions): SoftHyphenFault[];
export type { BundleValue, SoftHyphenFault, SoftHyphenOptions };