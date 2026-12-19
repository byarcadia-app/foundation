import { describe, expect, it } from "vite-plus/test";

import { excerptAround } from "#src/index.ts";

describe("excerptAround", () => {
  const cases = [
    ["no hit leaves the text whole", "abc", "x", 2, "abc"],
    ["an empty needle leaves the text whole", "abc", "", 2, "abc"],
    ["a hit within the lead leaves the text whole", "one two three", "two", 4, "one two three"],
    ["opens on the word after the next space", "one two three four", "four", 8, "…three four"],
    ["never opens past the hit", "abcdefghijkl mno", "jkl", 3, "…ghijkl mno"],
    ["with no space it cuts at the lead", "abcdefghij", "hij", 2, "…fghij"],
    [
      "cuts the source, not the folded text, after a fold that grew",
      "Straße Straße Łódź",
      "lodz",
      8,
      "…Straße Łódź",
    ],
  ] as const;

  it.each(cases)("%s", (...[_name, value, needle, lead, excerpt]) => {
    expect(excerptAround(value, needle, lead)).toBe(excerpt);
  });
});
