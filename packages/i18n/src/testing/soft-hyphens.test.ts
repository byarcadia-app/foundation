import { describe, expect, it } from "vite-plus/test";

import { softHyphenFaults } from "./index.ts";

describe("softHyphenFaults on a text of the screen", () => {
  it("names a word longer than eleven letters that holds no soft hyphen", () => {
    const bundle = { home: { title: "Alle Veranstaltungen heute" } };

    expect(softHyphenFaults(bundle, { offScreen: [] })).toEqual([
      { fault: "long-word", key: "home.title", word: "Veranstaltungen" },
    ]);
  });

  it("passes a word of eleven letters", () => {
    expect(softHyphenFaults({ title: "Wochenenden" }, { offScreen: [] })).toEqual([]);
  });
});

describe("softHyphenFaults on a word that holds soft hyphens", () => {
  it("passes one whose every stretch fits", () => {
    const bundle = { terms: "Nutzungs\u00ADbedingungen" };

    expect(softHyphenFaults(bundle, { offScreen: [] })).toEqual([]);
  });

  it("names one with a stretch longer than the limit, and spells out the soft hyphen", () => {
    const bundle = { terms: "Nutzungsbedingun\u00ADgen" };

    expect(softHyphenFaults(bundle, { offScreen: [] })).toEqual([
      { fault: "long-word", key: "terms", word: "Nutzungsbedingun\\u00adgen" },
    ]);
  });
});

describe("softHyphenFaults on a text that leaves the screen", () => {
  it("names a soft hyphen in it", () => {
    const bundle = { export: { pdf: { title: "Öffnungs\u00ADzeiten" } } };

    expect(softHyphenFaults(bundle, { offScreen: ["export.pdf"] })).toEqual([
      { fault: "soft-hyphen", key: "export.pdf.title", word: "Öffnungs\\u00adzeiten" },
    ]);
  });

  it("names a soft hyphen of a text it nests, however deep", () => {
    const bundle = {
      home: { title: "Öffnungs\u00ADzeiten" },
      common: { heading_one: "$t(home.title)" },
      export: { title: '$t(common.heading, { "count": 1 }):' },
    };

    expect(softHyphenFaults(bundle, { offScreen: ["export"] })).toEqual([
      { fault: "soft-hyphen", key: "export.title", word: "Öffnungs\\u00adzeiten" },
    ]);
  });

  it("ends on a text that nests itself", () => {
    const bundle = { export: { title: "$t(export.title)" } };

    expect(softHyphenFaults(bundle, { offScreen: ["export"] })).toEqual([]);
  });

  it("asks no soft hyphen of a long word in it", () => {
    const bundle = { export: { pdf: { title: "Öffnungszeiten" } } };

    expect(softHyphenFaults(bundle, { offScreen: ["export.pdf"] })).toEqual([]);
  });
});

describe("softHyphenFaults and what is no word of the text", () => {
  it.each([
    "{{formattedDuration}} min",
    "{{- formattedDuration}} min",
    "$t(common.notAvailableYet)",
    "<highlightedPart>ja</highlightedPart> <lineBreakElement />",
  ])("reads past %s", (text) => {
    expect(softHyphenFaults({ value: text }, { offScreen: [] })).toEqual([]);
  });

  it("splits a compound at its hyphen", () => {
    const bundle = { title: "Adressen-Verwaltung" };

    expect(softHyphenFaults(bundle, { offScreen: [] })).toEqual([]);
  });

  it("reads a letter written with a separate accent as one letter", () => {
    const eleven = "Ärztekammer".normalize("NFD");
    const fourteen = "Öffnungszeiten".normalize("NFD");

    expect(softHyphenFaults({ eleven, fourteen }, { offScreen: [] })).toEqual([
      { fault: "long-word", key: "fourteen", word: fourteen },
    ]);
  });

  it("passes over a value that is no text", () => {
    const bundle = { count: 3, empty: null, on: true };

    expect(softHyphenFaults(bundle, { offScreen: [], longest: 3 })).toEqual([]);
  });

  it("reads a word through a tag around a stretch of it", () => {
    const bundle = { title: "Nutzungs<b>bedingungen</b>" };

    expect(softHyphenFaults(bundle, { offScreen: [] })).toEqual([
      { fault: "long-word", key: "title", word: "Nutzungsbedingungen" },
    ]);
  });

  it("ends a word at a tag that closes itself", () => {
    expect(softHyphenFaults({ title: "Öffnungs<br />zeiten" }, { offScreen: [] })).toEqual([]);
  });

  it("reads a word through a hyphen that never breaks", () => {
    const word = "Adressen\u2011Verwaltung";

    expect(softHyphenFaults({ title: word }, { offScreen: [] })).toEqual([
      { fault: "long-word", key: "title", word },
    ]);
  });
});

describe("softHyphenFaults and the keys the app lists", () => {
  it("covers each plural form of a listed key", () => {
    const bundle = { share_one: "Bei\u00ADspiel", share_ordinal_few: "Bei\u00ADspiel" };

    expect(softHyphenFaults(bundle, { offScreen: ["share"] })).toEqual([
      { fault: "soft-hyphen", key: "share_one", word: "Bei\\u00adspiel" },
      { fault: "soft-hyphen", key: "share_ordinal_few", word: "Bei\\u00adspiel" },
    ]);
  });

  it("covers no key that only starts with the same letters", () => {
    const bundle = { tag: "a", tagline: "Bei\u00ADspiel" };

    expect(softHyphenFaults(bundle, { offScreen: ["tag"] })).toEqual([]);
  });

  it("asks no soft hyphen of a word that stays whole", () => {
    const bundle = { tabs: { settings: "Einstellungen" } };

    expect(softHyphenFaults(bundle, { offScreen: [], whole: ["tabs"] })).toEqual([]);
  });

  it.each([
    ["offScreen", { offScreen: ["export.pfd"] }],
    ["whole", { offScreen: [], whole: ["export.pfd"] }],
  ])("throws on a key of %s that no text of the bundle has", (_, options) => {
    const bundle = { export: { pdf: "PDF" } };

    expect(() => softHyphenFaults(bundle, options)).toThrow(
      '"export.pfd" names no text of the bundle.',
    );
  });
});

describe("softHyphenFaults with a limit of the app", () => {
  it("names a word longer than it", () => {
    const bundle = { title: "Speichern Sichern" };

    expect(softHyphenFaults(bundle, { offScreen: [], longest: 8 })).toEqual([
      { fault: "long-word", key: "title", word: "Speichern" },
    ]);
  });
});
