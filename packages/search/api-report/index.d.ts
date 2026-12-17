/**
 * `value` shifted so the first hit is near the top of a clamped text, with "…" standing for what was
 * cut. It moves the window rather than shortening it: a line clamp still decides where it ends.
 * `needle` arrives already folded, as in `matchRanges`.
 */
export declare function excerptAround(value: string, needle: string, lead: number): string;
/**
 * Search-folded text, for both sides of a comparison: "lodz" finds "Łódź" and "strasse" finds
 * "Straße". Three whole-string passes rather than a loop over characters.
 */
export declare function foldForSearch(value: string): string;
type LetterSection<T> = {
  letter: string;
  items: T[];
};
/** The section a name belongs to: its folded first letter in upper case, `#` when it is no letter. */
export declare function letterOf(text: string): string;
/**
 * `items`, already in order, split into one section per letter of `letter(item)`, in the order each
 * letter first appears. It never sorts: the caller's order is the section order.
 */
export declare function sectionsByLetter<T>(items: readonly T[], letter: (item: T) => string): LetterSection<T>[];
type TextRange = {
  start: number;
  end: number;
};
/**
 * Where a folded needle sits in the unfolded `value`, so a caller can mark the characters a person
 * wrote rather than the ones the comparison ran on. `needle` arrives already folded.
 */
export declare function matchRanges(value: string, needle: string): TextRange[];
export type { LetterSection };