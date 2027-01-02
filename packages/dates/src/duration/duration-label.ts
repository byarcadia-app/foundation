import { spokenCount, unitWords } from "./unit-words.ts";
import type { Unit, UnitWords } from "./unit-words.ts";

/**
 * `written` for the screen, `0 h 42 m`; `short`, `0h 42m`, where the line has no room; `trimmed`,
 * `42 m`, and `shortTrimmed`, `42m`, the same two with zero hours left out; `spoken` for a screen
 * reader, `42 minutes`.
 */
export type DurationLabelStyle = "written" | "trimmed" | "short" | "shortTrimmed" | "spoken";

/**
 * `written`, `−2 m 45 s`, beside a `written` or `trimmed` duration; `short`, `−2m 45s`, beside a
 * `short` or `shortTrimmed` one; `long`, `−2 min 45 s`, with no duration beside it; `spoken`, `minus
 * 2 minutes 45 seconds`, for a screen reader.
 */
export type DurationChangeLabelStyle = "written" | "long" | "short" | "spoken";

type Part = { unit: Unit; count: number };

function assertFinite(seconds: number): void {
  if (!Number.isFinite(seconds)) {
    throw new RangeError(`A duration needs a finite number of seconds, got ${seconds}`);
  }
}

/** A no-break space keeps a count and its unit on one line; the space between two parts may wrap. */
const NO_BREAK_SPACE = "\u00A0";

function twoDigits(count: number): string {
  return String(count).padStart(2, "0");
}

function joinParts(
  words: UnitWords,
  notation: "written" | "long" | "short",
  parts: Part[],
): string {
  const units = notation === "short" ? words.short.units : words[notation];
  const gap = notation !== "short" || words.short.spaced ? NO_BREAK_SPACE : "";

  return parts
    .map(
      (part, index) =>
        `${index === 0 ? part.count : twoDigits(part.count)}${gap}${units[part.unit]}`,
    )
    .join(" ");
}

function spokenParts(words: UnitWords, parts: Part[], zeroUnit: Unit): string {
  const counted = parts.filter((part) => part.count > 0);

  if (counted.length === 0) {
    return spokenCount(words, zeroUnit, 0);
  }

  return counted.map((part) => spokenCount(words, part.unit, part.count)).join(" ");
}

/**
 * A duration in hours and minutes, rounded to the nearest minute: `9 h 12 m`, `9 Std. 12 Min.`,
 * `9 godz. 12 min`. Under an hour, `written` reads `0 h 05 m` and `trimmed` `5 m`. A no-break space
 * (U+00A0), or none in a short English, French or Spanish one, joins a count to its unit: a line wraps between parts.
 */
export function durationLabel(
  language: string,
  seconds: number,
  style: DurationLabelStyle = "written",
): string {
  assertFinite(seconds);
  if (seconds < 0) {
    throw new RangeError(`A duration cannot be negative, got ${seconds} seconds`);
  }

  const words = unitWords(language);
  const totalMinutes = Math.round(seconds / 60);
  const hours = Math.floor(totalMinutes / 60);
  const parts: Part[] = [
    { unit: "hour", count: hours },
    { unit: "minute", count: totalMinutes % 60 },
  ];

  if (style === "spoken") {
    return spokenParts(words, parts, "minute");
  }

  const notation = style === "short" || style === "shortTrimmed" ? "short" : "written";
  const trims = style === "trimmed" || style === "shortTrimmed";

  return joinParts(words, notation, trims && hours === 0 ? parts.slice(1) : parts);
}

function changeParts(magnitude: number): Part[] {
  const parts: Part[] = [
    { unit: "hour", count: Math.floor(magnitude / 3600) },
    { unit: "minute", count: Math.floor(magnitude / 60) % 60 },
    { unit: "second", count: magnitude % 60 },
  ];
  const first = parts.findIndex((part) => part.count > 0);

  return first === -1 ? [{ unit: "second", count: 0 }] : parts.slice(first);
}

/**
 * How much a duration changed, signed and rounded to the nearest second: `−2 m 45 s`,
 * `−2 min 45 s`, `−2m 45s`, `+1 h 02 min 45 s`. The largest unit leads, each one after it takes two
 * digits, and no change reads `0 s` with no sign. A no-break space, or none, joins count and unit.
 */
export function durationChangeLabel(
  language: string,
  seconds: number,
  style: DurationChangeLabelStyle,
): string {
  assertFinite(seconds);

  const words = unitWords(language);
  const magnitude = Math.round(Math.abs(seconds));
  const shorter = seconds < 0;
  const parts = changeParts(magnitude);

  if (style === "spoken") {
    const spoken = spokenParts(words, parts, "second");

    if (magnitude === 0) {
      return spoken;
    }

    return `${shorter ? words.minus : words.plus} ${spoken}`;
  }

  const label = joinParts(words, style, parts);

  if (magnitude === 0) {
    return label;
  }

  return `${shorter ? "−" : "+"}${label}`;
}
