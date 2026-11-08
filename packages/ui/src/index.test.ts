import { describe, expect, expectTypeOf, test } from "vite-plus/test";

import * as ui from "#src/index.ts";
import type { GlassEffectModule, SymbolsModule, UiRouter } from "#src/index.ts";
import type {
  ExpoGlassEffect,
  ExpoRouter,
  ExpoSymbols,
  TypedExpoRouter,
} from "#test/expo-modules.ts";

describe("the modules an app imports from ui", () => {
  test("ui exports the accessibility, color scheme and haptics modules", () => {
    expect(Object.keys(ui)).toEqual(
      expect.arrayContaining([
        "ReduceMotionBridge",
        "useReduceMotion",
        "useReduceTransparency",
        "COLOR_SCHEMES",
        "createColorScheme",
        "createHaptics",
      ]),
    );
  });
});

describe("the app's modules UiProvider takes", () => {
  test("expo-glass-effect's module fits", () => {
    expectTypeOf<ExpoGlassEffect>().toExtend<GlassEffectModule>();
  });

  test("expo-symbols' module fits, though it types a symbol's name as its SF Symbol union", () => {
    expectTypeOf<ExpoSymbols>().toExtend<SymbolsModule>();
  });

  test("expo-router's router fits, with typed routes or without", () => {
    expectTypeOf<ExpoRouter>().toExtend<UiRouter>();
    expectTypeOf<TypedExpoRouter>().toExtend<UiRouter>();
  });
});
