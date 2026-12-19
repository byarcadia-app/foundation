import { normalizeForSearch } from "#src/folding/fold.ts";

type TextRange = { start: number; end: number };

/**
 * Where a folded needle sits in the unfolded `value`, so a caller can mark the characters a person
 * wrote rather than the ones the comparison ran on. `needle` arrives already folded.
 */
export function matchRanges(value: string, needle: string): TextRange[] {
  if (needle.length === 0) {
    return [];
  }

  const { text, sourceAt } = normalizeForSearch(value);
  const ranges: TextRange[] = [];

  for (let at = text.indexOf(needle); at !== -1; at = text.indexOf(needle, at + needle.length)) {
    const after = at + needle.length;

    // A needle can end inside one source character, "stras" against "Straße" where `ß` folded to
    // two, and half a character cannot be marked. Walking past every unit the last source
    // character produced makes the range cover it whole.
    const lastSource = sourceAt[after - 1] ?? 0;
    let unit = after;
    while (unit < sourceAt.length && sourceAt[unit] === lastSource) {
      unit += 1;
    }

    ranges.push({
      start: sourceAt[at] ?? 0,
      end: unit < sourceAt.length ? (sourceAt[unit] ?? value.length) : value.length,
    });
  }

  return ranges;
}
