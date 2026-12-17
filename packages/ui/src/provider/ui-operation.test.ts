import { describe, expectTypeOf, test } from "vite-plus/test";

import type {
  HapticsConfig,
  HapticsOperation,
  UiErrorHandler,
  UiOperation,
  UiProviderProps,
} from "#src/index.ts";

/** An app's union that includes `UiOperation` beside its own writes, as error-reporting types it. */
type AppOperation = "person.create" | "settings.openUrl" | UiOperation;

/** An app's union that retypes a few of the Package's tags by hand and misses the rest. */
type StaleOperation = "person.create" | "ui.acknowledgements.load";

type CaptureException<Operation> = (cause: unknown, context: { operation: Operation }) => void;

describe("UiOperation", () => {
  test("namespaces every tag under ui.", () => {
    expectTypeOf<UiOperation>().toExtend<`ui.${string}`>();
  });

  test("holds every haptic createHaptics reports", () => {
    expectTypeOf<HapticsOperation>().toExtend<UiOperation>();
    expectTypeOf<HapticsOperation>().toEqualTypeOf<
      | "ui.haptics.light"
      | "ui.haptics.medium"
      | "ui.haptics.heavy"
      | "ui.haptics.success"
      | "ui.haptics.warning"
      | "ui.haptics.error"
      | "ui.haptics.selection"
    >();
  });

  test("an app's captureException fits UiProvider and createHaptics once its union includes it", () => {
    expectTypeOf<CaptureException<AppOperation>>().toExtend<UiErrorHandler>();
    expectTypeOf<CaptureException<AppOperation>>().toExtend<
      NonNullable<UiProviderProps["onError"]>
    >();
    expectTypeOf<CaptureException<AppOperation>>().toExtend<
      NonNullable<HapticsConfig["onError"]>
    >();
  });

  test("a union that misses a tag does not fit", () => {
    expectTypeOf<CaptureException<StaleOperation>>().not.toExtend<UiErrorHandler>();
  });
});
