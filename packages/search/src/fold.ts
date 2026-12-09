/**
 * What `NFD` leaves alone: a stroked, dotless or ligature letter is its own code point, so no
 * decomposition folds it, and iOS smart punctuation types `’` where a person means `'`.
 */
const FOLDED_CHARACTERS = new Map([
  ["ł", "l"],
  ["Ł", "l"],
  ["ß", "ss"],
  ["ẞ", "ss"],
  ["œ", "oe"],
  ["Œ", "oe"],
  ["æ", "ae"],
  ["Æ", "ae"],
  ["ø", "o"],
  ["Ø", "o"],
  ["đ", "d"],
  ["Đ", "d"],
  ["ı", "i"],
  ["ð", "d"],
  ["Ð", "d"],
  ["þ", "th"],
  ["Þ", "th"],
  ["ħ", "h"],
  ["Ħ", "h"],
  ["ə", "e"],
  ["Ə", "e"],
  ["‘", "'"],
  ["’", "'"],
  ["ʻ", "'"],
  ["ʼ", "'"],
  ["ʿ", "'"],
]);

const COMBINING_MARKS = /\p{M}+/gu;

/** Built from the table's own keys, so the class and the lookup cannot fall out of step. */
const FOLDED_CHARACTER = new RegExp(`[${[...FOLDED_CHARACTERS.keys()].join("")}]`, "g");

/**
 * Search-folded text, for both sides of a comparison: "lodz" finds "Łódź" and "strasse" finds
 * "Straße". Three whole-string passes rather than a loop over characters.
 */
export function foldForSearch(value: string): string {
  return value
    .normalize("NFD")
    .replace(COMBINING_MARKS, "")
    .replace(FOLDED_CHARACTER, (char) => FOLDED_CHARACTERS.get(char) ?? char)
    .toLowerCase();
}

export type NormalizedText = {
  text: string;
  /**
   * For each code unit of `text`, where it came from in `value`. Folding is not length-preserving:
   * `ß` becomes two characters, so an offset into `text` is not one into the source.
   */
  sourceAt: readonly number[];
};

/**
 * The same folding plus the map back to the source, for a caller that has to point at a character
 * rather than compare. It folds per character, which costs what `foldForSearch` avoids: call it for
 * the rows on screen, never for a whole journal.
 */
export function normalizeForSearch(value: string): NormalizedText {
  let text = "";
  const sourceAt: number[] = [];
  let source = 0;

  for (const char of value) {
    const folded = foldForSearch(char);
    text += folded;

    for (let unit = 0; unit < folded.length; unit++) {
      sourceAt.push(source);
    }

    source += char.length;
  }

  return { text, sourceAt };
}
