// Holds `rules.ts` to PNG headers built by hand, offline.

import { describe, expect, it } from "vite-plus/test";

import { DUO_SIZE, pngProblems, SHOT_SIZE, UNIVERSAL_SIZE } from "./rules.ts";

const u32 = (n: number): number[] => [24, 16, 8, 0].map((shift) => (n >>> shift) & 0xff);

/** One chunk: its length, its type, `data` and a zero CRC, which the check does not read. */
const chunk = (type: string, data: number[]): number[] => [
  ...u32(data.length),
  ...new TextEncoder().encode(type),
  ...data,
  0,
  0,
  0,
  0,
];

type PngHeader = {
  width?: number;
  height?: number;
  bitDepth?: number;
  colourType?: number;
  extra?: string[];
};

/** A PNG's signature, its IHDR and `extra` chunk types, each with no data. */
function png({
  width = SHOT_SIZE.width,
  height = SHOT_SIZE.height,
  bitDepth = 8,
  colourType = 2,
  extra = [],
}: PngHeader = {}): Uint8Array {
  const ihdr = [...u32(width), ...u32(height), bitDepth, colourType, 0, 0, 0];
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
    ...extra.flatMap((type) => chunk(type, [])),
    ...chunk("IEND", []),
  ]);
}

describe("pngProblems", () => {
  it("passes an 8-bit RGB PNG of 1320 × 2868", () => {
    expect(pngProblems(png({ extra: ["IDAT"] }))).toEqual([]);
  });
  it("names another size", () => {
    expect(pngProblems(png({ width: 1284, height: 2778 }))).toEqual([
      "1284 × 2778, not 1320 × 2868",
    ]);
  });
  it("names an alpha channel", () => {
    expect(pngProblems(png({ colourType: 6 }))).toEqual([
      "8-bit RGB with alpha, not 8-bit RGB with no alpha channel",
    ]);
  });
  it("names a transparency chunk on RGB", () => {
    expect(pngProblems(png({ extra: ["tRNS"] }))).toEqual(["a transparency chunk (tRNS)"]);
  });
  it("holds a PNG to the size it is asked for", () => {
    expect(pngProblems(png({ width: 2007, height: 2853 }), DUO_SIZE)).toEqual([]);
    expect(pngProblems(png({ width: 5244, height: 2950 }), UNIVERSAL_SIZE)).toEqual([]);
    expect(pngProblems(png(), DUO_SIZE)).toEqual(["1320 × 2868, not 2007 × 2853"]);
  });
  it("names a file that is not a PNG", () => {
    expect(pngProblems(new TextEncoder().encode("GIF89a, not a PNG at all, long enough"))).toEqual([
      "not a PNG",
    ]);
  });
});
