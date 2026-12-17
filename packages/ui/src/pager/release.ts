/** A box on screen, in window points. */
export type Frame = {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
};

/** A point on screen, in window points. */
export type Point = { readonly x: number; readonly y: number };

/** A release at this speed or faster, in points per millisecond, is a flick (Board `id/Motion`). */
export const FLICK_SPEED = 0.4;
/** Under Reduce Motion the pager does not follow the finger: a swipe this long turns the page. */
export const SWIPE_DISTANCE = 40;
/** Past the first or the last page the pager follows the finger a third of the way. */
const RUBBER_BAND = 1 / 3;

/** Whether a touch at `point` starts inside one of `frames`; a frame not on screen yet is `null`. */
export function isInsideAny(point: Point, frames: readonly (Frame | null)[]): boolean {
  "worklet";
  return frames.some(
    (frame) =>
      frame !== null &&
      point.x >= frame.x &&
      point.x <= frame.x + frame.width &&
      point.y >= frame.y &&
      point.y <= frame.y + frame.height,
  );
}

/** The pager's offset under the finger, from `min` (the last page) to `max` (the first). */
export function rubberBand(offset: number, min: number, max: number): number {
  "worklet";
  if (offset > max) {
    return max + (offset - max) * RUBBER_BAND;
  }
  if (offset < min) {
    return min + (offset - min) * RUBBER_BAND;
  }
  return offset;
}

/**
 * The page a released pager lands on, and whether a flick took it there. A flick turns one page; a
 * slow release lands on the nearest one; under Reduce Motion a 40 pt swipe turns one.
 */
export function pageAfterRelease({
  from,
  count,
  width,
  translation,
  velocity,
  isReduceMotion,
}: {
  from: number;
  count: number;
  width: number;
  translation: number;
  /** In points per second, as the gesture reports it. */
  velocity: number;
  isReduceMotion: boolean;
}): { page: number; isFlick: boolean } {
  "worklet";
  const speed = velocity / 1000;
  const isFlick = Math.abs(speed) >= FLICK_SPEED;
  let page = from;
  if (isFlick) {
    page = from + (speed < 0 ? 1 : -1);
  } else if (isReduceMotion) {
    if (Math.abs(translation) >= SWIPE_DISTANCE) {
      page = from + (translation < 0 ? 1 : -1);
    }
  } else if (width > 0) {
    page = Math.round(from - translation / width);
  }
  const landed = Math.max(0, Math.min(count - 1, page));
  return { page: landed, isFlick: isFlick && landed !== from };
}
