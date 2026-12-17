import { describe, expect, it } from "vite-plus/test";

import { letterOf, sectionsByLetter } from "./index.ts";

const name = (item: string): string => item;

describe("letterOf", () => {
  const cases = [
    ["a plain letter", "anna", "A"],
    ["a folded Polish letter", "Łódź", "L"],
    ["an accented letter", "Élodie", "E"],
    ["a ligature that folds to two letters", "Æsir", "A"],
    ["a sharp s that folds to two letters", "Straße", "S"],
    ["a letter outside Latin", "Жук", "Ж"],
    ["a digit", "7 Eleven", "#"],
    ["a symbol", "@home", "#"],
    ["a leading space", " anna", "#"],
    ["an empty text", "", "#"],
  ] as const;

  it.each(cases)("%s", (...[_name, text, letter]) => {
    expect(letterOf(text)).toBe(letter);
  });
});

describe("sectionsByLetter", () => {
  it("returns no section for no item", () => {
    expect(sectionsByLetter([], name)).toEqual([]);
  });

  it("groups items by folded first letter, in order of first appearance", () => {
    expect(sectionsByLetter(["Ala", "Łódź", "Adam", "Lublin", "9 lives", "Zoe"], name)).toEqual([
      { letter: "A", items: ["Ala", "Adam"] },
      { letter: "L", items: ["Łódź", "Lublin"] },
      { letter: "#", items: ["9 lives"] },
      { letter: "Z", items: ["Zoe"] },
    ]);
  });

  it("reads the letter from the selector", () => {
    const people = [{ name: "Ewa" }, { name: "Ela" }];

    expect(sectionsByLetter(people, (person) => person.name)).toEqual([
      { letter: "E", items: people },
    ]);
  });
});
