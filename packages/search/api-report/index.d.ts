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
type TextRange = {
  start: number;
  end: number;
};
/**
 * Where a folded needle sits in the unfolded `value`, so a caller can mark the characters a person
 * wrote rather than the ones the comparison ran on. `needle` arrives already folded.
 */
export declare function matchRanges(value: string, needle: string): TextRange[];
export {};