import { describe, expectTypeOf, it } from "vite-plus/test";

import { createBiometrics } from "#src/index.ts";
import type { Biometrics } from "#src/index.ts";
import type { ExpoLocalAuthentication } from "#test/expo-local-authentication.ts";

/** What an app writes, over expo-local-authentication's own declarations. */
function createExpoBiometrics(localAuthentication: ExpoLocalAuthentication): Biometrics {
  return createBiometrics({ localAuthentication });
}

/** A module without the prompt the Package shows. */
function createWithoutPrompt(
  localAuthentication: Omit<ExpoLocalAuthentication, "authenticateAsync">,
): Biometrics {
  // @ts-expect-error: the Package calls `authenticateAsync`.
  return createBiometrics({ localAuthentication });
}

describe("createBiometrics", () => {
  it("takes expo-local-authentication's module whole", () => {
    expectTypeOf(createExpoBiometrics).parameter(0).toEqualTypeOf<ExpoLocalAuthentication>();
    expectTypeOf(createWithoutPrompt).returns.toEqualTypeOf<Biometrics>();
  });
});
