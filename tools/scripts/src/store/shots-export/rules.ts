// What `bascripts store shots-export` holds its input and output to, offline: the Canvas's `list_files` saved in
// the runtime cache, a Board against it, the Store shots the Board names and their sizes.

import * as z from "zod/mini";

import {
  DUO_DIR,
  DUO_LANDSCAPE_SIZE,
  DUO_SIZE,
  sameOrientation,
  sha256Of,
  SHOT_SIZE,
  type Size,
  UNIVERSAL,
  UNIVERSAL_SIZE,
} from "#src/store/shots/rules.ts";

/**
 * The size of a Store shot by its path below its locale's folder. A Duo shot is landscape when the
 * Board draws it `drawn` px wide and tall as the landscape size, portrait otherwise.
 */
export function sizeOf(path: string, drawn?: Size): Size {
  if (path === UNIVERSAL) {
    return UNIVERSAL_SIZE;
  }
  if (!path.startsWith(`${DUO_DIR}/`)) {
    return SHOT_SIZE;
  }
  const landscape =
    drawn?.width === DUO_LANDSCAPE_SIZE.width && drawn.height === DUO_LANDSCAPE_SIZE.height;
  return landscape ? DUO_LANDSCAPE_SIZE : DUO_SIZE;
}

/** The problems of Duo shots in both orientations: one `duo/` folder holds one, in every locale. */
export function duoMixed(shots: readonly { file: string; size: Size }[]): string[] {
  const duo = shots.filter(({ file }) => file.includes(`/${DUO_DIR}/`));
  const [first] = duo;
  if (first === undefined) {
    return [];
  }
  return duo
    .filter(({ size }) => !sameOrientation(size, first.size))
    .map(
      ({ file, size }) =>
        `${file} is ${size.width} × ${size.height}, but ${first.file} is ${first.size.width} × ${first.size.height}: the Duo shots hold one orientation`,
    );
}

/** The Canvas's file of a Board: `boards/` holds the files below `project/` (docs/design/README.md). */
export const canvasPathOf = (boardPath: string): string => `project/${boardPath}`;

const replySchema = z.object({
  files: z.array(z.object({ path: z.string(), sha256: z.optional(z.string()) })),
  // Files of the artifact type that `files` leaves out, one `<path> <bytes>` a line.
  of_type_paths_and_bytes: z.optional(z.string()),
});
const BYTE_COUNT_LINE = /^(.+) (\d+)$/u;

/** The `sha256` of each file the Canvas's `list_files` reply names, by its path on the Canvas. */
export type Manifest = ReadonlyMap<string, string>;

/** A `list_files` reply: the files it gives a `sha256` for, and those it gives a byte count for. */
export type Reply = { manifest: Manifest; byteCounts: ReadonlyMap<string, number> };

/** What a saved `list_files` reply says of each file; null when `text` is not such a reply. */
export function parseReply(text: string): Reply | null {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return null;
  }
  const parsed = replySchema.safeParse(json);
  if (!parsed.success) {
    return null;
  }
  const { files, of_type_paths_and_bytes: lines = "" } = parsed.data;
  return {
    manifest: new Map(
      files.flatMap(({ path, sha256 }) => (sha256 === undefined ? [] : [[path, sha256]])),
    ),
    byteCounts: new Map(
      lines.split("\n").flatMap((line): [string, number][] => {
        const [, path, bytes] = BYTE_COUNT_LINE.exec(line) ?? [];
        return path === undefined ? [] : [[path, Number(bytes)]];
      }),
    ),
  };
}

/** The Canvas's `list_files` reply as saved in the cache; null when it is not one. */
export function parseManifest(text: string): Manifest | null {
  return parseReply(text)?.manifest ?? null;
}

/**
 * Why `copy` is not the file the reply names at `path`, in words that follow the copy's name; null
 * when it is. A `sha256` decides where the reply gives one, else the byte count.
 */
export function copyProblem(
  { manifest, byteCounts }: Reply,
  path: string,
  copy: Uint8Array,
): string | null {
  const sha256 = manifest.get(path);
  if (sha256 !== undefined) {
    return sha256 === sha256Of(copy) ? null : "is not the one files.json lists";
  }
  const bytes = byteCounts.get(path);
  if (bytes === undefined) {
    return "is not named in files.json";
  }
  return bytes === copy.length
    ? null
    : `is ${copy.length} bytes, not the ${bytes} files.json lists`;
}

/** One line per Board whose bytes are not the Canvas's, as the manifest lists them. */
export function boardDrift(
  manifest: Manifest,
  boards: readonly { path: string; sha256: string }[],
): string[] {
  return boards.flatMap(({ path, sha256 }) => {
    const live = manifest.get(canvasPathOf(path));
    if (live === undefined) {
      return [`${path}: not on the Canvas`];
    }
    return live === sha256
      ? []
      : [`${path}: ${sha256.slice(0, 12)} here, ${live.slice(0, 12)} on the Canvas`];
  });
}

// A Board's script carries its preview size as `data-props='{"$preview":{"width":…,"height":…}}'`.
const PREVIEW_PROPS = /<script\b[^>]*\bdata-props='([^']*)'/u;
const previewSchema = z.object({ $preview: z.object({ width: z.int().check(z.positive()) }) });

/** The width of a Board's `$preview`, which the Canvas lays it out at; null when it names none. */
export function previewWidthOf(board: string): number | null {
  const props = PREVIEW_PROPS.exec(board)?.[1];
  if (props === undefined) {
    return null;
  }
  let json: unknown;
  try {
    json = JSON.parse(props);
  } catch {
    return null;
  }
  const parsed = previewSchema.safeParse(json);
  return parsed.success ? parsed.data.$preview.width : null;
}

// A Board's link to a Google Fonts stylesheet, `https://fonts.googleapis.com/css2?…`.
const GOOGLE_FONTS_LINK = /<link\b[^>]*\bhref=["']https:\/\/fonts\.googleapis\.com\/css2\?/u;

/**
 * True when a Board loads a Google Fonts stylesheet. A Board drawn in system fonts loads none, and
 * then no web font has to load before its shots are taken.
 */
export const loadsGoogleFonts = (board: string): boolean => GOOGLE_FONTS_LINK.test(board);

// A font file of a Google Fonts stylesheet: `url(https://fonts.gstatic.com/…)`, quoted or not.
const FONT_URL = /url\(\s*['"]?(https:\/\/fonts\.gstatic\.com\/[^)'"\s]+)['"]?\s*\)/gu;
// The family's static files, `/s/<family>/<version>/<file>.woff2`, fixed bytes per version.
const STATIC_FONT = /^https:\/\/fonts\.gstatic\.com\/s\/[a-z0-9]+\/v\d+\/[\w-]+\.woff2$/u;

/**
 * True when a Google Fonts stylesheet loads only the family's static files. The API at times names a
 * kit built on request, `/l/font?kit=…`, in their place: its advances differ by a fraction of a
 * pixel, which moves every glyph of the family on the pixel grid.
 */
export function loadsStaticFonts(css: string): boolean {
  const urls = [...css.matchAll(FONT_URL)].map((match) => match[1] ?? "");
  return urls.length > 0 && urls.every((url) => STATIC_FONT.test(url));
}

/** A locale's shot names in one order, to compare two locales by. */
const shape = (names: string[]): string => [...names].sort().join(", ");

// `<locale>/<NN>-<slug>`, `<locale>/duo/<NN>-<slug>` or `<locale>/universal`: the Listing locale's
// folder and the PNG's path below it, as `data-shot` writes it.
const SHOT_ID =
  /^([a-z]{2,3}(?:-[A-Z]{2})?)\/((?:duo\/)?\d{2}-[a-z0-9]+(?:-[a-z0-9]+)*|universal)$/u;

/**
 * The PNG paths under the Store shot folder for the Board's `data-shot` ids, or the problems: an id
 * of another shape, one twice, a locale the Listing lacks or has alone, or a locale whose shots are
 * not those of the Listing's first locale.
 */
export function shotFiles(
  ids: readonly string[],
  locales: readonly string[],
): { files: string[] } | { problems: string[] } {
  const problems: string[] = [];
  const byLocale = new Map<string, string[]>();
  for (const id of ids) {
    const match = SHOT_ID.exec(id);
    if (match?.[1] === undefined || match[2] === undefined) {
      problems.push(`"${id}" is not <locale>/[duo/]<NN>-<slug> or <locale>/universal`);
      continue;
    }
    const names = byLocale.get(match[1]) ?? [];
    if (names.includes(match[2])) {
      problems.push(`"${id}" is on the Board twice`);
      continue;
    }
    byLocale.set(match[1], [...names, match[2]]);
  }
  for (const locale of locales) {
    if (!byLocale.has(locale)) {
      problems.push(`${locale}: a Listing locale with no Store shots on the Board`);
    }
  }
  for (const locale of byLocale.keys()) {
    if (!locales.includes(locale)) {
      problems.push(`${locale}: Store shots for a locale the Listing does not have`);
    }
  }
  // Every locale holds the shots of the Listing's first locale that has any: en-US for an app that lists it first.
  const reference = locales.find((locale) => byLocale.has(locale));
  const shots = reference === undefined ? undefined : byLocale.get(reference);
  for (const [locale, names] of byLocale) {
    if (reference !== undefined && shots !== undefined && shape(names) !== shape(shots)) {
      problems.push(`${locale}: ${shape(names)}, not ${reference}'s ${shape(shots)}`);
    }
  }
  if (ids.length === 0) {
    problems.push("the Board names no Store shot (data-shot)");
  }
  if (problems.length > 0) {
    return { problems };
  }
  return {
    files: [...byLocale].flatMap(([locale, names]) => names.map((name) => `${locale}/${name}.png`)),
  };
}
