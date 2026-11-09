import { matchRanges } from "#src/match-ranges.ts";

/**
 * `value` shifted so the first hit is near the top of a clamped text, with "…" standing for what was
 * cut. It moves the window rather than shortening it: a line clamp still decides where it ends.
 * `needle` arrives already folded, as in `matchRanges`.
 */
export function excerptAround(value: string, needle: string, lead: number): string {
  const [first] = matchRanges(value, needle);
  if (first === undefined || first.start <= lead) {
    return value;
  }

  // Forward to the next space, so the excerpt opens on a whole word, but never past the hit
  // itself, which would cut off the thing the person searched for.
  const space = value.indexOf(" ", first.start - lead);
  const from = space === -1 || space >= first.start ? first.start - lead : space + 1;

  return `…${value.slice(from)}`;
}
