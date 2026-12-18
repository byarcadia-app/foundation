// Holds `files.ts` to a folder of Store shots built by hand: each rule turns red on its
// own case, and a folder that keeps them passes.

import { mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";

import { afterAll, describe, expect, it } from "vite-plus/test";

import { SETTINGS, temporaryDirectory, removeTemporary } from "#test/store/example-app.ts";
import { png, writePng } from "#test/store/png-fixtures.ts";

import { checkShots, formatShotFinding, MAX_SHOTS, shotNamesIn } from "./files.ts";

afterAll(removeTemporary);

const NAMES = ["01-lock.png", "02-home.png"];

/** A Store shot folder with `names` in every Example locale, then `edit` run on it. */
function shots(names: string[] = NAMES, edit: (dir: string) => void = () => {}): string {
  const dir = temporaryDirectory();
  for (const locale of SETTINGS.locales) {
    for (const name of names) {
      writePng(join(dir, locale, name));
    }
  }
  edit(dir);
  return dir;
}

const lines = (dir: string): string[] =>
  checkShots(dir, SETTINGS.locales).map((finding) => formatShotFinding(finding));

describe("checkShots", () => {
  it("passes a folder that keeps every rule", () => {
    expect(lines(shots())).toEqual([]);
  });
  it("ignores a hidden file", () => {
    const dir = shots(NAMES, (root) =>
      writePng(join(root, "pl", ".DS_Store"), new Uint8Array([1])),
    );
    expect(lines(dir)).toEqual([]);
  });
  it("turns red on a wrong size", () => {
    const dir = shots(NAMES, (root) =>
      writePng(join(root, "pl", "01-lock.png"), png({ width: 1284, height: 2778 })),
    );
    expect(lines(dir)).toEqual(["pl/01-lock.png — png: 1284 × 2778, not 1320 × 2868"]);
  });
  it("turns red on an alpha channel", () => {
    const dir = shots(NAMES, (root) =>
      writePng(join(root, "de-DE", "02-home.png"), png({ colourType: 6 })),
    );
    expect(lines(dir)).toEqual([
      "de-DE/02-home.png — png: 8-bit RGB with alpha, not 8-bit RGB with no alpha channel",
    ]);
  });
  it("turns red on a file that is no PNG", () => {
    const dir = shots(NAMES, (root) =>
      writePng(join(root, "pl", "01-lock.png"), new Uint8Array([1])),
    );
    expect(lines(dir)).toEqual(["pl/01-lock.png — png: not a PNG"]);
  });
  it("turns red on a bad name", () => {
    const dir = shots(["1-lock.png", "02-Home.png", "03-lock.jpg"]);
    const detail = "not <NN>-<slug>.png (two digits, a lowercase slug), duo/ or universal.png";
    expect(lines(dir).filter((line) => line.startsWith("en-US/"))).toEqual([
      `en-US/02-Home.png — name: ${detail}`,
      `en-US/03-lock.jpg — name: ${detail}`,
      `en-US/1-lock.png — name: ${detail}`,
    ]);
  });
  it("turns red on a locale with no folder", () => {
    const dir = shots(NAMES, (root) => rmSync(join(root, "pl"), { recursive: true }));
    expect(lines(dir)).toEqual(["pl — locales: a Listing locale with no folder"]);
  });
  it("turns red on a locale missing a Store shot", () => {
    const dir = shots(NAMES, (root) => writePng(join(root, "pl", "03-today.png")));
    expect(lines(dir)).toEqual([
      "pl — locales: 01-lock.png, 02-home.png, 03-today.png, not en-US's 01-lock.png, 02-home.png",
    ]);
  });
  it("turns red on a folder of a locale the Listing lacks", () => {
    const dir = shots(NAMES, (root) => writePng(join(root, "fr-FR", "01-lock.png")));
    expect(lines(dir)).toEqual(["fr-FR — locales: not a Listing locale's folder"]);
  });
  it("turns red on a locale with no Store shot", () => {
    const dir = shots(NAMES, (root) => {
      rmSync(join(root, "pl"), { recursive: true });
      mkdirSync(join(root, "pl"));
    });
    expect(lines(dir)).toEqual([
      "pl — count: 0 Store shot(s), not 1 to 10",
      "pl — locales: no Store shot, not en-US's 01-lock.png, 02-home.png",
    ]);
  });
  it("turns red on more than ten Store shots in a locale", () => {
    const names = Array.from(
      { length: MAX_SHOTS + 1 },
      (_, i) => `${String(i).padStart(2, "0")}-a.png`,
    );
    const dir = shots(names);
    expect(lines(dir)[0]).toBe("en-US — count: 11 Store shot(s), not 1 to 10");
  });
  it("turns red on a missing folder", () => {
    expect(lines(join(temporaryDirectory(), "nope"))).toEqual(["store/shots — folder: missing"]);
  });
});

/** A folder whose every locale also holds `duo/01-lock.png` and `universal.png`, then `edit` run on it. */
const full = (edit: (dir: string) => void = () => {}): string =>
  shots(NAMES, (root) => {
    for (const locale of SETTINGS.locales) {
      writePng(join(root, locale, "duo", "01-lock.png"), png({ width: 2007, height: 2853 }));
      writePng(join(root, locale, "universal.png"), png({ width: 5244, height: 2950 }));
    }
    edit(root);
  });

describe("checkShots on the iPhone Duo set and the universal asset", () => {
  it("passes both, each at its own size", () => {
    expect(lines(full())).toEqual([]);
  });
  it("turns red on an iPhone Duo shot of another size", () => {
    const dir = full((root) => writePng(join(root, "pl", "duo", "01-lock.png")));
    expect(lines(dir)).toEqual(["pl/duo/01-lock.png — png: 1320 × 2868, not 2007 × 2853"]);
  });
  it("passes a landscape iPhone Duo set in every locale", () => {
    const dir = full((root) => {
      for (const locale of SETTINGS.locales) {
        writePng(join(root, locale, "duo", "01-lock.png"), png({ width: 2853, height: 2007 }));
      }
    });
    expect(lines(dir)).toEqual([]);
  });
  it("turns red on a landscape set of another size", () => {
    const dir = full((root) => {
      for (const locale of SETTINGS.locales) {
        writePng(join(root, locale, "duo", "01-lock.png"), png({ width: 2853, height: 2008 }));
      }
    });
    expect(lines(dir)[0]).toBe("en-US/duo/01-lock.png — png: 2853 × 2008, not 2853 × 2007");
  });
  it("turns red on a folder that mixes both orientations", () => {
    const dir = full((root) => {
      writePng(join(root, "pl", "duo", "02-home.png"), png({ width: 2853, height: 2007 }));
      for (const locale of SETTINGS.locales.filter((name) => name !== "pl")) {
        writePng(join(root, locale, "duo", "02-home.png"), png({ width: 2007, height: 2853 }));
      }
    });
    expect(lines(dir)).toEqual([
      "pl/duo/02-home.png — orientation: 2853 × 2007, but pl/duo/01-lock.png is 2007 × 2853: one folder holds one orientation",
    ]);
  });
  it("turns red on locales whose duo/ folders differ in orientation", () => {
    const dir = full((root) =>
      writePng(join(root, "pl", "duo", "01-lock.png"), png({ width: 2853, height: 2007 })),
    );
    expect(lines(dir)).toEqual([
      "pl/duo — orientation: 2853 × 2007, but en-US/duo is 2007 × 2853: every locale holds one orientation",
    ]);
  });
  it("turns red on a universal asset of another size or with alpha", () => {
    const dir = full((root) =>
      writePng(
        join(root, "pl", "universal.png"),
        png({ width: 3840, height: 2160, colourType: 6 }),
      ),
    );
    expect(lines(dir)).toEqual([
      "pl/universal.png — png: 3840 × 2160, not 5244 × 2950",
      "pl/universal.png — png: 8-bit RGB with alpha, not 8-bit RGB with no alpha channel",
    ]);
  });
  it("turns red on a locale that lacks what another locale holds", () => {
    const dir = full((root) => {
      rmSync(join(root, "pl", "duo"), { recursive: true });
      rmSync(join(root, "pl", "universal.png"));
    });
    expect(lines(dir)).toEqual([
      "pl — locales: 01-lock.png, 02-home.png, not en-US's 01-lock.png, 02-home.png, duo/01-lock.png, universal.png",
    ]);
  });
  it("turns red on a bad name in duo/, an empty duo/ and a duo that is a file", () => {
    const dir = full((root) => {
      writePng(join(root, "en-US", "duo", "lock.png"), png({ width: 2007, height: 2853 }));
      rmSync(join(root, "pl", "duo"), { recursive: true });
      mkdirSync(join(root, "pl", "duo"));
      rmSync(join(root, "de-DE", "duo"), { recursive: true });
      writePng(join(root, "de-DE", "duo"));
    });
    expect(lines(dir).filter((line) => !line.includes("— locales:"))).toEqual([
      "en-US/duo/lock.png — name: not <NN>-<slug>.png: two digits, a lowercase slug",
      "de-DE/duo — name: not <NN>-<slug>.png (two digits, a lowercase slug), duo/ or universal.png",
      "pl/duo — count: 0 Store shot(s), not 1 to 10",
    ]);
  });
});

describe("shotNamesIn", () => {
  it("lists a locale's Store shots in byte order, leaving other files out", () => {
    const dir = shots(["02-home.png", "01-lock.png", "notes.txt"]);
    expect(shotNamesIn(join(dir, "en-US"))).toEqual(["01-lock.png", "02-home.png"]);
  });
});
