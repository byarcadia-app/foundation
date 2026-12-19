import { describe, expect, it } from "vite-plus/test";

import { matchRanges } from "#src/index.ts";

// A combining acute accent, built at runtime so no formatter can compose it into the letter before.
const ACUTE = String.fromCodePoint(0x0301);
const DECOMPOSED = `Lo${ACUTE}dz`;

describe("matchRanges", () => {
  const cases = [
    ["an empty needle marks nothing", "abc", "", []],
    ["an empty value marks nothing", "", "a", []],
    ["no hit marks nothing", "Łódź", "krakow", []],
    ["a folded needle marks the source it came from", "Łódź", "lodz", [{ start: 0, end: 4 }]],
    [
      "every hit is marked",
      "ala ma ala",
      "ala",
      [
        { start: 0, end: 3 },
        { start: 7, end: 10 },
      ],
    ],
    [
      "hits are consecutive, never overlapping",
      "aaaa",
      "aa",
      [
        { start: 0, end: 2 },
        { start: 2, end: 4 },
      ],
    ],
    ["the tail after a hit is not a second hit", "aaa", "aa", [{ start: 0, end: 2 }]],
    ['„stras" in „Straße" marks „Straß" whole', "Straße", "stras", [{ start: 0, end: 5 }]],
    ["the whole folded word ends at the source's end", "Straße", "strasse", [{ start: 0, end: 6 }]],
    ["a hit that starts inside ß starts at ß", "Straße", "se", [{ start: 4, end: 6 }]],
    [
      "a hit after a fold that grew is shifted back",
      "Straße Łódź",
      "lodz",
      [{ start: 7, end: 11 }],
    ],
    ["an emoji is marked as both its units", "a😀b", "😀", [{ start: 1, end: 3 }]],
    ["a hit after an emoji", "a😀b", "b", [{ start: 3, end: 4 }]],
    ["a hit after an emoji and a fold", "a😀ł", "l", [{ start: 3, end: 4 }]],
    ["a hit ending on a base letter takes its accent", DECOMPOSED, "lo", [{ start: 0, end: 3 }]],
    ["a hit spanning an accent covers it", DECOMPOSED, "od", [{ start: 1, end: 4 }]],
    [
      "a needle of the whole folded value marks the whole value",
      DECOMPOSED,
      "lodz",
      [{ start: 0, end: 5 }],
    ],
    [
      "a needle of the whole folded sentence marks the whole sentence",
      "Zażółć gęślą jaźń",
      "zazolc gesla jazn",
      [{ start: 0, end: 17 }],
    ],
    [
      "a needle of the whole folded word with ß and an umlaut marks the whole word",
      "Übermäßig",
      "ubermassig",
      [{ start: 0, end: 9 }],
    ],
    [
      "a needle of the whole folded phrase marks the whole phrase",
      "Élève à Noël",
      "eleve a noel",
      [{ start: 0, end: 12 }],
    ],
    [
      "a needle of the whole folded value with an emoji marks all its units",
      "a😀ł",
      "a😀l",
      [{ start: 0, end: 4 }],
    ],
    [
      "a needle of the whole folded ligatures marks them whole",
      "ÆØŒ",
      "aeooe",
      [{ start: 0, end: 3 }],
    ],
    ["a hit that starts inside þ starts at þ", "Þorlákshöfn", "hor", [{ start: 0, end: 3 }]],
    [
      "a needle of the whole folded name with þ marks the whole name",
      "Þorlákshöfn",
      "thorlakshofn",
      [{ start: 0, end: 11 }],
    ],
    ["a typed apostrophe marks a typographic one", "N’Djamena", "n'dj", [{ start: 0, end: 4 }]],
  ] as const;

  it.each(cases)("%s", (...[_name, value, needle, ranges]) => {
    expect(matchRanges(value, needle)).toEqual(ranges);
  });
});
