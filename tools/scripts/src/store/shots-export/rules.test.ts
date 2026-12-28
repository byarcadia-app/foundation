// Holds `rules.ts` to a made-up Board's shot ids and a `list_files` reply typed out, offline: no
// browser and no Canvas.

import { describe, expect, it } from "vite-plus/test";

import {
  DUO_LANDSCAPE_SIZE,
  DUO_SIZE,
  SHOT_SIZE,
  type Size,
  UNIVERSAL_SIZE,
} from "#src/store/shots/rules.ts";

import {
  boardDrift,
  copyProblem,
  duoMixed,
  loadsGoogleFonts,
  loadsStaticFonts,
  parseManifest,
  parseReply,
  previewWidthOf,
  shotFiles,
  sizeOf,
} from "./rules.ts";

describe("shotFiles", () => {
  const LOCALES = ["en-US", "pl"];

  it("names one PNG per shot, under its locale", () => {
    expect(
      shotFiles(["en-US/01-lock", "en-US/02-home", "pl/01-lock", "pl/02-home"], LOCALES),
    ).toEqual({
      files: ["en-US/01-lock.png", "en-US/02-home.png", "pl/01-lock.png", "pl/02-home.png"],
    });
  });
  it("refuses a locale the Listing lacks, and one the Board lacks", () => {
    expect(shotFiles(["en-US/01-lock", "de-DE/01-lock"], LOCALES)).toEqual({
      problems: [
        "pl: a Listing locale with no Store shots on the Board",
        "de-DE: Store shots for a locale the Listing does not have",
      ],
    });
  });
  it("refuses a locale whose shots are not the Listing's first locale's", () => {
    expect(shotFiles(["en-US/01-lock", "en-US/02-home", "pl/01-lock"], LOCALES)).toEqual({
      problems: ["pl: 01-lock, not en-US's 01-lock, 02-home"],
    });
  });
  it("holds every locale to the Listing's first locale, whatever the Board's order", () => {
    expect(shotFiles(["pl/01-lock", "en-US/01-lock", "en-US/02-home"], LOCALES)).toEqual({
      problems: ["pl: 01-lock, not en-US's 01-lock, 02-home"],
    });
  });
  it("refuses an id of another shape, or one twice", () => {
    expect(
      shotFiles(["en-US/lock", "en-US/01-lock", "en-US/01-lock", "pl/01-lock"], LOCALES),
    ).toEqual({
      problems: [
        '"en-US/lock" is not <locale>/[duo/]<NN>-<slug> or <locale>/universal',
        '"en-US/01-lock" is on the Board twice',
      ],
    });
  });
  it("names the PNGs of the iPhone Duo set and the universal asset", () => {
    expect(
      shotFiles(
        [
          "en-US/01-lock",
          "en-US/duo/01-lock",
          "en-US/universal",
          "pl/01-lock",
          "pl/duo/01-lock",
          "pl/universal",
        ],
        LOCALES,
      ),
    ).toEqual({
      files: [
        "en-US/01-lock.png",
        "en-US/duo/01-lock.png",
        "en-US/universal.png",
        "pl/01-lock.png",
        "pl/duo/01-lock.png",
        "pl/universal.png",
      ],
    });
  });
  it("refuses a locale that lacks the iPhone Duo set another locale has", () => {
    expect(shotFiles(["en-US/01-lock", "en-US/duo/01-lock", "pl/01-lock"], LOCALES)).toEqual({
      problems: ["pl: 01-lock, not en-US's 01-lock, duo/01-lock"],
    });
  });
  it("refuses a Board with no shot", () => {
    expect(shotFiles([], [])).toEqual({ problems: ["the Board names no Store shot (data-shot)"] });
  });
});

describe("sizeOf", () => {
  it("reads a Store shot's size from its path below the locale", () => {
    expect(sizeOf("01-lock.png")).toBe(SHOT_SIZE);
    expect(sizeOf("duo/01-lock.png")).toBe(DUO_SIZE);
    expect(sizeOf("universal.png")).toBe(UNIVERSAL_SIZE);
  });
  it("reads a Duo shot's orientation from the size the Board draws", () => {
    expect(sizeOf("duo/01-lock.png", { width: 2007, height: 2853 })).toBe(DUO_SIZE);
    expect(sizeOf("duo/01-lock.png", { width: 2853, height: 2007 })).toBe(DUO_LANDSCAPE_SIZE);
  });
});

const shot = (file: string, size: Size): { file: string; size: Size } => ({ file, size });

describe("duoMixed", () => {
  it("takes one orientation in every locale", () => {
    expect(
      duoMixed([
        shot("en-US/01-lock.png", SHOT_SIZE),
        shot("en-US/duo/01-lock.png", DUO_LANDSCAPE_SIZE),
        shot("pl/duo/01-lock.png", DUO_LANDSCAPE_SIZE),
      ]),
    ).toEqual([]);
  });
  it("names a Duo shot in the other orientation", () => {
    expect(
      duoMixed([
        shot("en-US/duo/01-lock.png", DUO_SIZE),
        shot("pl/duo/01-lock.png", DUO_LANDSCAPE_SIZE),
      ]),
    ).toEqual([
      "pl/duo/01-lock.png is 2853 × 2007, but en-US/duo/01-lock.png is 2007 × 2853: the Duo shots hold one orientation",
    ]);
  });
});

describe("parseManifest and boardDrift", () => {
  const reply = JSON.stringify({
    version: "1-a",
    files: [
      { path: "index.html", sha256: "aa" },
      { path: "project/store/Shots.dc.html", sha256: "b".repeat(64) },
      { path: "project/linked.dc.html", ref: "another artifact" },
    ],
  });

  it("reads the sha256 of each file the reply lists, by its path on the Canvas", () => {
    expect(parseManifest(reply)).toEqual(
      new Map([
        ["index.html", "aa"],
        ["project/store/Shots.dc.html", "b".repeat(64)],
      ]),
    );
  });
  it("is null for text that is not a list_files reply", () => {
    expect(parseManifest("not json")).toBeNull();
    expect(parseManifest('{"files": "none"}')).toBeNull();
  });
  it("passes a Board equal to the Canvas's", () => {
    const manifest = parseManifest(reply) ?? new Map<string, string>();
    expect(boardDrift(manifest, [{ path: "store/Shots.dc.html", sha256: "b".repeat(64) }])).toEqual(
      [],
    );
  });
  it("names a Board that differs from the Canvas, or is not on it", () => {
    const manifest = parseManifest(reply) ?? new Map<string, string>();
    expect(
      boardDrift(manifest, [
        { path: "store/Shots.dc.html", sha256: "c".repeat(64) },
        { path: "store/New.dc.html", sha256: "d".repeat(64) },
      ]),
    ).toEqual([
      `store/Shots.dc.html: ${"c".repeat(12)} here, ${"b".repeat(12)} on the Canvas`,
      "store/New.dc.html: not on the Canvas",
    ]);
  });
});

const RUNTIME = "artifact-type/dc-runtime.js";

/** `of_type_paths_and_bytes` with the runtime's line between two others. */
const byteCountLines = (bytes: number): string =>
  `artifact-type/app.js 801\n${RUNTIME} ${bytes}\nartifact-type/x.json 8`;

/** What a test's `list_files` reply holds beside an empty `files`. */
type ReplyFields = {
  files?: { path: string; sha256: string }[];
  of_type_paths_and_bytes?: string;
};

describe("parseReply and copyProblem", () => {
  const copy = new TextEncoder().encode("// runtime\n");
  /** The problem of the 11-byte `copy` under a reply that holds `fields`. */
  const problem = (fields: ReplyFields): string | null => {
    const reply = parseReply(JSON.stringify({ files: [], ...fields }));
    return reply === null ? "not a reply" : copyProblem(reply, RUNTIME, copy);
  };

  it("holds a file to the byte count of its of_type_paths_and_bytes line", () => {
    expect(problem({ of_type_paths_and_bytes: byteCountLines(11) })).toBeNull();
    expect(problem({ of_type_paths_and_bytes: byteCountLines(12) })).toBe(
      "is 11 bytes, not the 12 files.json lists",
    );
  });
  it("holds a file to its sha256, where the reply gives one, over its byte count", () => {
    expect(
      problem({
        files: [{ path: RUNTIME, sha256: "0".repeat(64) }],
        of_type_paths_and_bytes: `${RUNTIME} 11`,
      }),
    ).toBe("is not the one files.json lists");
  });
  it("names a file the reply does not name", () => {
    expect(problem({})).toBe("is not named in files.json");
    expect(problem({ of_type_paths_and_bytes: "artifact-type/app.js 11" })).toBe(
      "is not named in files.json",
    );
  });
});

/** A Board whose script carries `props` as its data-props. */
const board = (props: string): string =>
  `<x-dc></x-dc>\n<script type="text/x-dc" data-dc-script data-props='${props}'>\nclass Component {}\n</script>`;

/** One `@font-face` rule of a Google Fonts stylesheet, loading `url`. */
const fontFace = (url: string): string =>
  `/* latin */\n@font-face {\n  font-family: 'Example Sans';\n  font-style: normal;\n  font-weight: 500;\n  font-display: swap;\n  src: url(${url}) format('woff2');\n}\n`;
const STATIC_LATIN =
  "https://fonts.gstatic.com/s/spacegrotesk/v22/V8mDoQDjQSkFtoMM3T6r8E7mPbF4C_k3HqU.woff2";
const STATIC_LATIN_EXT =
  "https://fonts.gstatic.com/s/spacegrotesk/v22/V8mDoQDjQSkFtoMM3T6r8E7mPb94C_k3HqUtEw.woff2";
const KIT =
  "https://fonts.gstatic.com/l/font?kit=V8mloQDjQSkFtoMM3T6r8E7mF71Q-gOoraIAEj7oUSkoFDG70JFMnmBvWvQ8kCxHL2QLkQ&skey=c04ef52a878abc32&v=v22";

describe("loadsStaticFonts", () => {
  it("holds a stylesheet whose every font is a static file of the family", () => {
    expect(loadsStaticFonts(fontFace(STATIC_LATIN) + fontFace(STATIC_LATIN_EXT))).toBe(true);
  });
  it("reads a font URL in quotes as one without", () => {
    expect(
      loadsStaticFonts(fontFace(`'${STATIC_LATIN}'`) + fontFace(`"${STATIC_LATIN_EXT}"`)),
    ).toBe(true);
    expect(loadsStaticFonts(fontFace(`'${KIT}'`))).toBe(false);
  });
  it("refuses a stylesheet that names a kit built on request, even beside a static file", () => {
    expect(loadsStaticFonts(fontFace(KIT))).toBe(false);
    expect(loadsStaticFonts(fontFace(STATIC_LATIN) + fontFace(KIT))).toBe(false);
  });
  it("refuses a stylesheet that names no font", () => {
    expect(loadsStaticFonts("")).toBe(false);
    expect(loadsStaticFonts("/* Font family not found */")).toBe(false);
  });
});

describe("loadsGoogleFonts", () => {
  it("is true for a Board that links a Google Fonts stylesheet", () => {
    expect(
      loadsGoogleFonts(
        '<link href="https://fonts.googleapis.com/css2?family=Example+Sans:wght@500&amp;display=swap" rel="stylesheet">',
      ),
    ).toBe(true);
  });
  it("is false for a Board drawn in system fonts alone", () => {
    expect(loadsGoogleFonts('<link rel="preconnect" href="https://fonts.googleapis.com">')).toBe(
      false,
    );
    expect(loadsGoogleFonts('<div style="font-family: -apple-system, ui-serif"></div>')).toBe(
      false,
    );
  });
});

describe("previewWidthOf", () => {
  it("reads the width of the Board's $preview", () => {
    expect(previewWidthOf(board('{"$preview":{"width":2768,"height":4900}}'))).toBe(2768);
  });
  it("is null with no $preview, a width that is no whole number or props that are not JSON", () => {
    expect(previewWidthOf("<x-dc></x-dc>")).toBeNull();
    expect(previewWidthOf(board('{"title":"Shots"}'))).toBeNull();
    expect(previewWidthOf(board('{"$preview":{"width":"2768"}}'))).toBeNull();
    expect(previewWidthOf(board("{$preview:"))).toBeNull();
  });
});
