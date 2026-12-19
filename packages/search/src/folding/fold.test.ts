import { describe, expect, it } from "vite-plus/test";

import { foldForSearch } from "#src/index.ts";

// A combining acute accent, built at runtime so no formatter can compose it into the letter before.
const ACUTE = String.fromCodePoint(0x0301);

// Expected values are typed by hand: a test that asks the code for its answer agrees with it.
describe("foldForSearch", () => {
  const cases = [
    ["pl", "Łódź", "lodz"],
    ["pl", "Zażółć gęślą jaźń", "zazolc gesla jazn"],
    ["de", "Straße", "strasse"],
    ["de", "ẞ", "ss"],
    ["de", "Übermäßig", "ubermassig"],
    ["fr", "Cœur", "coeur"],
    ["fr", "Élève à Noël", "eleve a noel"],
    ["fr", "Ça", "ca"],
    ["es", "Mañana", "manana"],
    ["es", "Pingüino", "pinguino"],
    ["pt", "Coração", "coracao"],
    ["pt", "Avô", "avo"],
    ["en", "Encyclopædia", "encyclopaedia"],
    ["en", "Naïve café", "naive cafe"],
    ["other", "Søren", "soren"],
    ["other", "Đorđe", "dorde"],
    ["other", "ÆØŒ", "aeooe"],
    ["tr", "Diyarbakır", "diyarbakir"],
    ["is", "Reyðarfjörður", "reydarfjordur"],
    ["is", "Þorlákshöfn", "thorlakshofn"],
    ["mt", "Ħamrun", "hamrun"],
    ["az", "Ərdəbil", "erdebil"],
    ["en", "N’Djamena", "n'djamena"],
    ["en", "‘quoted’", "'quoted'"],
    ["haw", "Oʻahu", "o'ahu"],
    ["other", "Naʼvi", "na'vi"],
    ["ar", "Saʿdi", "sa'di"],
  ] as const;

  it.each(cases)("%s: „%s” folds to „%s”", (_locale, value, folded) => {
    expect(foldForSearch(value)).toBe(folded);
  });

  it("leaves text with nothing to fold as lower case only", () => {
    expect(foldForSearch("Grateful 3 😀")).toBe("grateful 3 😀");
  });

  it("folds a decomposed accent the same as a composed one", () => {
    expect(foldForSearch(`Lo${ACUTE}dz`)).toBe("lodz");
  });

  it("folds an empty string to an empty string", () => {
    expect(foldForSearch("")).toBe("");
  });
});
