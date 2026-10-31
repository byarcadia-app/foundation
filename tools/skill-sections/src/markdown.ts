/** A code fence at any indent, so one inside a list item counts. */
const FENCE = /^[ \t]*(`{3,}|~{3,})/;
const ATX = /^ {0,3}(#{1,6})[ \t]+(.*?)(?:[ \t]+#+)?[ \t]*$/;

type Heading = { level: number; anchor: string; line: number };

/** GitHub's anchor for a heading: the rendered text lowercased, all but letters, digits, spaces, `-` and `_` dropped, spaces hyphens. */
function slug(text: string): string {
  return text
    .replaceAll(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .toLowerCase()
    .replaceAll(/[^\p{L}\p{M}\p{N}\p{Pc} -]/gu, "")
    .replaceAll(" ", "-");
}

/** Each ATX heading outside a code fence; a repeated anchor is numbered `-1`, `-2` as GitHub numbers it. */
function headings(lines: string[]): Heading[] {
  const seen = new Map<string, number>();
  let fence: string | undefined;
  return lines.flatMap((line, index) => {
    const marker = FENCE.exec(line)?.[1];
    if (marker !== undefined && (fence === undefined || marker.startsWith(fence))) {
      fence = fence === undefined ? marker : undefined;
      return [];
    }
    const match = fence === undefined ? ATX.exec(line) : null;
    if (match === null) {
      return [];
    }
    const [, hashes = "", text = ""] = match;
    const base = slug(text);
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    return [{ level: hashes.length, anchor: count === 0 ? base : `${base}-${count}`, line: index }];
  });
}

/** The section under the heading with `anchor`, from that heading up to the next of its level or above. */
export function sectionOf(markdown: string, anchor: string): string | undefined {
  const lines = markdown.split("\n");
  const all = headings(lines);
  const start = all.find((heading) => heading.anchor === anchor);
  if (start === undefined) {
    return undefined;
  }
  const end = all.find((heading) => heading.line > start.line && heading.level <= start.level);
  return lines.slice(start.line, end?.line).join("\n").trimEnd();
}
