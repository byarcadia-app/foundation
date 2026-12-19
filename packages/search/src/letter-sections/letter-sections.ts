import { foldForSearch } from "#src/folding/fold.ts";

const LETTER = /^\p{L}$/u;

export type LetterSection<T> = {
  letter: string;
  data: T[];
};

/** The section a name belongs to: its folded first letter in upper case, `#` when it is no letter. */
export function letterOf(text: string): string {
  const [first = ""] = foldForSearch(text);

  return LETTER.test(first) ? first.toUpperCase() : "#";
}

/**
 * `items`, already in order, split into one section per letter of `letter(item)`, in the order each
 * letter first appears. It never sorts: the caller's order is the section order.
 */
export function sectionsByLetter<T>(
  items: readonly T[],
  letter: (item: T) => string,
): LetterSection<T>[] {
  const sections: LetterSection<T>[] = [];
  const byLetter = new Map<string, LetterSection<T>>();

  for (const item of items) {
    const key = letterOf(letter(item));
    let section = byLetter.get(key);

    if (section === undefined) {
      section = { letter: key, data: [] };
      byLetter.set(key, section);
      sections.push(section);
    }

    section.data.push(item);
  }

  return sections;
}
