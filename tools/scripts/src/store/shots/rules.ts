// What `bascripts store shots` holds the Store shot files to, offline: the size of each set and
// each PNG's header.

import { createHash } from "node:crypto";

export type Size = { readonly width: number; readonly height: number };

/** App Store Connect's 6.9" iPhone size, which it scales down to the smaller iPhones. */
export const SHOT_SIZE: Size = { width: 1320, height: 2868 };
/** The iPhone Duo inner display, portrait: no other size scales into it. */
export const DUO_SIZE: Size = { width: 2007, height: 2853 };
/** The iPhone Duo inner display, landscape: the size an unfolded Duo runs an app in. */
export const DUO_LANDSCAPE_SIZE: Size = { width: 2853, height: 2007 };
/** The sizes a `duo/` set takes, one orientation per set. */
export const DUO_SIZES: readonly Size[] = [DUO_SIZE, DUO_LANDSCAPE_SIZE];
/** The universal creative asset: one image for the product page header and the search results. */
export const UNIVERSAL_SIZE: Size = { width: 5244, height: 2950 };
/** A locale's folder of iPhone Duo screenshots, beside its 6.9" ones. */
export const DUO_DIR = "duo";
/** A locale's universal creative asset, beside its 6.9" screenshots. */
export const UNIVERSAL = "universal.png";

/** The width and height in a PNG's header; null when `bytes` is no PNG. */
export function pngSize(bytes: Uint8Array): Size | null {
  if (!isPng(bytes)) {
    return null;
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  return { width: view.getUint32(16), height: view.getUint32(20) };
}

/** True when `size` and `other` are both landscape or both portrait. */
export const sameOrientation = (size: Size, other: Size): boolean =>
  size.width > size.height === other.width > other.height;

export const sha256Of = (bytes: Uint8Array): string =>
  createHash("sha256").update(bytes).digest("hex");

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const RGB = 2;
const isPng = (bytes: Uint8Array): boolean =>
  bytes.length >= 33 &&
  PNG_SIGNATURE.every((byte, at) => bytes[at] === byte) &&
  new TextDecoder().decode(bytes.subarray(12, 16)) === "IHDR";
const COLOUR_TYPES: Record<number, string> = {
  0: "greyscale",
  2: "RGB",
  3: "indexed colour",
  4: "greyscale with alpha",
  6: "RGB with alpha",
};

/**
 * What keeps `bytes` from being a Store shot App Store Connect takes at `size`: not a PNG, another
 * size, not 8-bit RGB, or a transparency chunk. Empty when it is one.
 */
export function pngProblems(bytes: Uint8Array, size: Size = SHOT_SIZE): string[] {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (!isPng(bytes)) {
    return ["not a PNG"];
  }
  const problems: string[] = [];
  const width = view.getUint32(16);
  const height = view.getUint32(20);
  if (width !== size.width || height !== size.height) {
    problems.push(`${width} × ${height}, not ${size.width} × ${size.height}`);
  }
  const bitDepth = view.getUint8(24);
  const colourType = view.getUint8(25);
  if (colourType !== RGB || bitDepth !== 8) {
    const colour = COLOUR_TYPES[colourType] ?? `colour type ${colourType}`;
    problems.push(`${bitDepth}-bit ${colour}, not 8-bit RGB with no alpha channel`);
  }
  for (let at = 8; at + 8 <= bytes.length; at += 12 + view.getUint32(at)) {
    if (new TextDecoder().decode(bytes.subarray(at + 4, at + 8)) === "tRNS") {
      problems.push("a transparency chunk (tRNS)");
    }
  }
  return problems;
}
