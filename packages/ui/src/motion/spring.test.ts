import { describe, expect, test } from "vite-plus/test";

import { isAtRest, springConfig, springStep } from "#src/index.ts";
import type { Spring, SpringState } from "#src/index.ts";

/** The spring's path from 0 to 1, a frame of 1/60 s at a time, until it rests or 2 s pass. */
function run(spring: Spring, velocity = 0): number[] {
  let state: SpringState = { position: 0, velocity };
  const path: number[] = [];
  for (let frame = 0; frame < 120; frame += 1) {
    state = springStep(state, { target: 1, seconds: 1 / 60, spring });
    path.push(state.position);
    if (isAtRest(state, 1, { distance: 1e-3, speed: 1e-2 })) {
      break;
    }
  }
  return path;
}

describe("springConfig", () => {
  test("turns a response and a damping into the stiffness and damping of a unit mass", () => {
    const { mass, stiffness, damping } = springConfig({ response: 0.5, damping: 0.7 });

    expect(mass).toBe(1);
    expect(stiffness).toBeCloseTo((2 * Math.PI) ** 2 / 0.25, 6);
    expect(damping / (2 * Math.sqrt(stiffness))).toBeCloseTo(0.7, 6);
  });

  test("defaults to a 0.4 s response and critical damping", () => {
    const { stiffness, damping } = springConfig();

    expect(stiffness).toBeCloseTo((2 * Math.PI) ** 2 / 0.16, 6);
    expect(damping).toBeCloseTo(2 * Math.sqrt(stiffness), 6);
  });

  test("fills each missing field on its own", () => {
    expect(springConfig({ damping: 0.8 }).stiffness).toBeCloseTo(springConfig().stiffness, 6);
    expect(springConfig({ response: 0.4 })).toEqual(springConfig());
  });
});

describe("springStep", () => {
  test("settles without a bounce by default, within about 0.6 s", () => {
    const path = run({});

    expect(Math.max(...path)).toBeLessThanOrEqual(1);
    expect(path.length).toBeLessThanOrEqual(45);
    expect(path.at(-1)).toBeCloseTo(1, 2);
  });

  test("overshoots slightly at damping 0.8, as after a flick", () => {
    const overshoot = Math.max(...run({ damping: 0.8 })) - 1;

    expect(overshoot).toBeGreaterThan(0.005);
    expect(overshoot).toBeLessThan(0.03);
  });

  test("carries a flick's velocity past the target before it pulls back", () => {
    const path = run({ damping: 0.8 }, 20);

    expect(Math.max(...path)).toBeGreaterThan(1.05);
    expect(path.at(-1)).toBeCloseTo(1, 2);
  });

  test("takes the default spring when none is given", () => {
    const state: SpringState = { position: 0, velocity: 0 };

    expect(springStep(state, { target: 1, seconds: 0.1 })).toEqual(
      springStep(state, { target: 1, seconds: 0.1, spring: {} }),
    );
  });

  test("a long step lands where many short ones do", () => {
    const state: SpringState = { position: 0, velocity: 0 };
    let stepped = state;
    for (let index = 0; index < 10; index += 1) {
      stepped = springStep(stepped, { target: 1, seconds: 0.05 });
    }

    const whole = springStep(state, { target: 1, seconds: 0.5 });

    expect(whole.position).toBeCloseTo(stepped.position, 3);
  });
});

describe("isAtRest", () => {
  test("is true within both the distance and the speed", () => {
    expect(
      isAtRest({ position: 0.9995, velocity: 0.005 }, 1, { distance: 1e-3, speed: 1e-2 }),
    ).toBe(true);
  });

  test("is false while the position is too far from the target", () => {
    expect(isAtRest({ position: 0.9, velocity: 0 }, 1, { distance: 1e-3, speed: 1e-2 })).toBe(
      false,
    );
  });

  test("is false while the spring still moves fast, in either direction", () => {
    expect(isAtRest({ position: 1, velocity: -0.5 }, 1, { distance: 1e-3, speed: 1e-2 })).toBe(
      false,
    );
  });
});
