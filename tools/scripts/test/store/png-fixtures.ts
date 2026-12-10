// A PNG built by hand for the Store shot tests: the signature, an IHDR and the chunk types asked for,
// each with no data. The check reads headers and chunk types, so nothing more is needed.

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

import { SHOT_SIZE } from "#src/store/shots/rules.ts";

const u32 = (n: number): number[] => [24, 16, 8, 0].map((shift) => (n >>> shift) & 0xff);

const chunk = (type: string, data: number[]): number[] => [
  ...u32(data.length),
  ...new TextEncoder().encode(type),
  ...data,
  0,
  0,
  0,
  0,
];

export type PngOptions = { width?: number; height?: number; colourType?: number; salt?: number };

/** A PNG; `salt` is one more chunk's length, so two PNGs of one size differ in their bytes. */
export function png({
  width = SHOT_SIZE.width,
  height = SHOT_SIZE.height,
  colourType = 2,
  salt = 0,
}: PngOptions = {}): Uint8Array {
  const ihdr = [...u32(width), ...u32(height), 8, colourType, 0, 0, 0];
  return new Uint8Array([
    0x89,
    0x50,
    0x4e,
    0x47,
    0x0d,
    0x0a,
    0x1a,
    0x0a,
    ...chunk("IHDR", ihdr),
    ...chunk(
      "IDAT",
      Array.from({ length: salt }, () => 0),
    ),
    ...chunk("IEND", []),
  ]);
}

/** `bytes` written at `path`, its directories made. */
export function writePng(path: string, bytes: Uint8Array = png()): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, bytes);
}
