import { describe, expectTypeOf, it } from "vite-plus/test";

import { createHaptics } from "#src/index.ts";
import type { Haptics } from "#src/index.ts";
import type { ExpoHaptics } from "#test/expo-haptics.ts";

/** What an app writes, over expo-haptics' own declarations. */
function createExpoHaptics(haptics: ExpoHaptics): Haptics {
  return createHaptics({ haptics, isEnabled: () => true });
}

/** A module without the selection tick the Package plays. */
function createWithoutSelection(haptics: Omit<ExpoHaptics, "selectionAsync">): Haptics {
  return createHaptics({
    // @ts-expect-error: the Package calls `selectionAsync`.
    haptics,
    isEnabled: () => true,
  });
}

/** A module whose impact styles are not the ones its `impactAsync` takes. */
function createWithForeignStyles(haptics: ExpoHaptics): Haptics {
  return createHaptics({
    // @ts-expect-error: `impactAsync` takes `ImpactFeedbackStyle`, not these strings.
    haptics: { ...haptics, ImpactFeedbackStyle: { Light: "l", Medium: "m", Heavy: "h" } as const },
    isEnabled: () => true,
  });
}

describe("createHaptics", () => {
  it("takes expo-haptics' module whole, and its calls take the module's own enums", () => {
    expectTypeOf(createExpoHaptics).parameter(0).toEqualTypeOf<ExpoHaptics>();
    expectTypeOf(createWithoutSelection).returns.toEqualTypeOf<Haptics>();
    expectTypeOf(createWithForeignStyles).returns.toEqualTypeOf<Haptics>();
  });
});
