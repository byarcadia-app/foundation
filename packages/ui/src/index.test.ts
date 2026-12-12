import type * as ExpoBlur from "expo-blur";
import { describe, expect, expectTypeOf, test } from "vite-plus/test";

import type {
  ExpoApplication,
  ExpoGlassEffect,
  ExpoRouter,
  ExpoSymbols,
  ExpoSymbolViewProps,
  TypedExpoRouter,
} from "#test/expo-modules.ts";

import * as ui from "./index.ts";
import type {
  ApplicationModule,
  BlurModule,
  GlassEffectModule,
  SymbolsModule,
  SymbolViewProps,
  UiRouter,
} from "./index.ts";

describe("the modules an app imports from ui", () => {
  test("ui exports the Dynamic Type hooks and the spring helpers", () => {
    expect(Object.keys(ui)).toEqual(
      expect.arrayContaining(["useIsAx", "useStacked", "springConfig", "springStep", "isAtRest"]),
    );
  });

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

  test("expo-symbols' props fit the props the Package passes, an Android weight object included", () => {
    expectTypeOf<ExpoSymbolViewProps>().toExtend<SymbolViewProps>();
  });

  test("expo-blur's module fits, though its BlurView is a class", () => {
    expectTypeOf<typeof ExpoBlur>().toExtend<BlurModule>();
  });

  test("expo-application's module fits appVersion", () => {
    expectTypeOf<ExpoApplication>().toExtend<ApplicationModule>();
  });

  test("expo-router's router fits, with typed routes or without", () => {
    expectTypeOf<ExpoRouter>().toExtend<UiRouter>();
    expectTypeOf<TypedExpoRouter>().toExtend<UiRouter>();
  });
});
