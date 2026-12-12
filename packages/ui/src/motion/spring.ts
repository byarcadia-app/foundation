/**
 * A spring as Board `id/Motion` names it. Both fields default to the 0.4 s spring that ends a
 * gesture with no bounce; a flick with momentum bounces slightly at `{ damping: 0.8 }`.
 */
export type Spring = {
  /** The period of the undamped swing in seconds; 0.4 when left out. */
  readonly response?: number;
  /** The damping ratio, `1` for no bounce; 1 when left out. */
  readonly damping?: number;
};

const DEFAULT_RESPONSE = 0.4;
const DEFAULT_DAMPING = 1;

/** A spring as Reanimated's physics takes it, with a mass of 1. */
export function springConfig(spring: Spring = {}): {
  mass: number;
  stiffness: number;
  damping: number;
} {
  "worklet";
  const response = spring.response ?? DEFAULT_RESPONSE;
  const damping = spring.damping ?? DEFAULT_DAMPING;
  const omega = (2 * Math.PI) / response;
  return { mass: 1, stiffness: omega * omega, damping: 2 * damping * omega };
}

/** Where a spring stands and how fast it moves, in units and units per second. */
export type SpringState = { readonly position: number; readonly velocity: number };

/** A step this long or shorter keeps the integration stable at every stiffness a screen is likely to use. */
const SUBSTEP_SECONDS = 1 / 240;

/** The spring `seconds` later, pulling towards `target`, integrated in small semi-implicit steps. */
export function springStep(
  state: SpringState,
  { target, seconds, spring }: { target: number; seconds: number; spring?: Spring },
): SpringState {
  "worklet";
  const { stiffness, damping } = springConfig(spring);
  const count = Math.max(1, Math.ceil(seconds / SUBSTEP_SECONDS));
  const h = seconds / count;
  let { position, velocity } = state;
  for (let index = 0; index < count; index += 1) {
    velocity += (-stiffness * (position - target) - damping * velocity) * h;
    position += velocity * h;
  }
  return { position, velocity };
}

/** Whether a spring has come to rest at `target`, within `distance` and `speed` per second. */
export function isAtRest(
  state: SpringState,
  target: number,
  { distance, speed }: { distance: number; speed: number },
): boolean {
  "worklet";
  return Math.abs(state.position - target) < distance && Math.abs(state.velocity) < speed;
}
