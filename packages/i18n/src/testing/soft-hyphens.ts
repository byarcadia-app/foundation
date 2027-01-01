/** What the app says of its texts for {@link softHyphenFaults}. */
export type SoftHyphenOptions = {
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

/** What ends a word: `{{value}}` and `$t(key)`, which `t` fills in, and a tag such as `<br/>`. */
const BREAKS = /\{\{.*?\}\}|\$t\(.*?\)|<[\w-]+\s*\/>/gs;

/** A tag of `Trans` around a stretch of text, which may stand inside a word. */
const WRAPPING_TAG = /<\/?[\w-]+>/g;

/** The key of each text that `$t(key)` nests. */
const NESTED_KEY = /\$t\(\s*([^\s,)]+)/g;

const PLURAL_SUFFIX = /(?:_ordinal)?_(?:zero|one|two|few|many|other)$/;

function textsOf(held: BundleValue, path: string): [key: string, text: string][] {
  if (held instanceof Object) {
    return Object.entries(held).flatMap(([key, under]) =>
      textsOf(under, path === "" ? key : `${path}.${key}`),
    );
  }

  // A number, a boolean and `null` are no text.
  return held === String(held) ? [[path, held]] : [];
}

const covers = (listed: string, key: string): boolean =>
  key === listed || key.startsWith(`${listed}.`) || key.replace(PLURAL_SUFFIX, "") === listed;

const isListed = (list: readonly string[], key: string): boolean =>
  list.some((listed) => covers(listed, key));

/** A text and each text it nests, which leave the screen with it. */
function withNested(
  text: string,
  texts: readonly (readonly [key: string, text: string])[],
  seen: ReadonlySet<string> = new Set(),
): string[] {
  const nested = [...text.matchAll(NESTED_KEY)].flatMap(([, named = ""]) =>
    seen.has(named)
      ? []
      : texts
          .filter(([key]) => key === named || key.replace(PLURAL_SUFFIX, "") === named)
          .flatMap(([, under]) => withNested(under, texts, new Set([...seen, named]))),
  );

  return [text, ...nested];
}

/** The runs of letters, which a soft hyphen and U+2011, the hyphen that never breaks, do not end. */
const wordsOf = (text: string): string[] =>
  text
    .replaceAll(BREAKS, " ")
    .replaceAll(WRAPPING_TAG, "")
    .match(/[\p{L}\p{M}\u00AD\u2011]+/gu) ?? [];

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

  const faultsOf = (key: string, text: string): SoftHyphenFault[] => {
    if (isListed(offScreen, key)) {
      return withNested(text, texts)
        .flatMap(wordsOf)
        .filter(holdsSoftHyphen)
        .map((word) => ({ fault: "soft-hyphen", key, word: spelled(word) }));
    }
    if (isListed(whole, key)) {
      return [];
    }

    return wordsOf(text)
      .filter(isTooLong)
      .map((word) => ({ fault: "long-word", key, word: spelled(word) }));
  };

  return texts.flatMap(([key, text]) => faultsOf(key, text));
}
