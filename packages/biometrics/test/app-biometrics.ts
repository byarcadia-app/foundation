import { createBiometrics } from "#src/index.ts";
import type { BiometricsConfig } from "#src/index.ts";

import { createFakeLocalAuthentication } from "./fake-local-authentication.ts";

/** An app's `createBiometrics` over a fake expo-local-authentication the test answers. */
export function appBiometrics(setup: { onError?: BiometricsConfig["onError"] } = {}) {
  const device = createFakeLocalAuthentication();
  return {
    ...createBiometrics({
      localAuthentication: device,
      ...(setup.onError === undefined ? {} : { onError: setup.onError }),
    }),
    device,
  };
}
