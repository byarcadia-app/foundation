/** What the app says of its texts for {@link softHyphenFaults}. */
export type SoftHyphenOptions = {
  /**
   * The keys of the texts that are printed, exported, shared or saved, which hold no soft hyphen. A
   * key covers the keys under it and its plural forms.
   */
  readonly offScreen: readonly string[];
  /** The keys whose words stay whole, such as a tab's label, which shrinks instead. */
  readonly whole?: readonly string[];
  /** The most letters a word may run without a soft hyphen; 11 by default. */
  readonly longest?: number;
};

/** One word of a bundle that breaks the rule of soft hyphens. */
export type SoftHyphenFault = {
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
export type BundleValue =
  | string
  | number
  | boolean
  | null
  | readonly BundleValue[]
  | { readonly [key: string]: BundleValue };

const SOFT_HYPHEN = "\u00AD";

/** What `t` fills in or reads as markup: `{{value}}`, `$t(key)` and the tags of `Trans`. */
const NOT_SHOWN = /\{\{.*?\}\}|\$t\(.*?\)|<\/?[\w-]+\s*\/?>/gs;

const PLURAL_SUFFIX = /(?:_ordinal)?_(?:zero|one|two|few|many|other)$/;

function textsOf(held: BundleValue, path: string): [key: string, text: string][] {
  if (held instanceof Object) {
    return Object.entries(held).flatMap(([key, under]) =>
      textsOf(under, path === "" ? key : `${path}.${key}`),
    );
  }

  return [[path, String(held)]];
}

const covers = (listed: string, key: string): boolean =>
  key === listed || key.startsWith(`${listed}.`) || key.replace(PLURAL_SUFFIX, "") === listed;

const wordsOf = (text: string): string[] =>
  text.replaceAll(NOT_SHOWN, " ").match(/[\p{L}\p{M}\u00AD]+/gu) ?? [];

const lettersOf = (stretch: string): number => stretch.match(/\p{L}/gu)?.length ?? 0;

const holdsSoftHyphen = (word: string): boolean => word.includes(SOFT_HYPHEN);

const spelled = (word: string): string => word.replaceAll(SOFT_HYPHEN, "\\u00ad");

/**
 * Each word of one language's bundle that breaks the rule of soft hyphens, for the app's tests to
 * hold to none. A word on the screen takes a soft hyphen where a stretch of it is longer than a line
 * holds at the largest text sizes, and a text that leaves the screen holds no soft hyphen.
 *
 * Throws on a listed key that no text of the bundle has: a list left behind by a renamed key would
 * otherwise check nothing.
 */
export function softHyphenFaults(
  bundle: Readonly<Record<string, BundleValue>>,
  { offScreen, whole = [], longest = 11 }: SoftHyphenOptions,
): SoftHyphenFault[] {
  const texts = textsOf(bundle, "");

  for (const listed of [...offScreen, ...whole]) {
    if (!texts.some(([key]) => covers(listed, key))) {
      throw new Error(`"${listed}" names no text of the bundle.`);
    }
  }

  const isTooLong = (word: string): boolean =>
    word.split(SOFT_HYPHEN).some((stretch) => lettersOf(stretch) > longest);

  return texts.flatMap(([key, text]) => {
    const leaves = offScreen.some((listed) => covers(listed, key));
    if (!leaves && whole.some((listed) => covers(listed, key))) {
      return [];
    }
    const fault = leaves ? "soft-hyphen" : "long-word";

    return wordsOf(text)
      .filter(leaves ? holdsSoftHyphen : isTooLong)
      .map((word) => ({ fault, key, word: spelled(word) }) as const);
  });
}
