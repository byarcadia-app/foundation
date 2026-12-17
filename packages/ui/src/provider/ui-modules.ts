import type { ComponentType, ReactNode } from "react";
import type { ColorValue, ViewProps } from "react-native";

import type { UiOperation } from "./ui-operation.ts";

/**
 * A component type whose props are checked both ways, so an app's module fits where the SDK types a
 * prop narrower than the Package passes it, as expo-symbols types `name` as its SF Symbol union.
 */
type BivariantComponent<Props> = { bivarianceHack(props: Props): ReactNode }["bivarianceHack"];

/** The props the Package passes to expo-glass-effect's `GlassView`. */
export type GlassViewProps = ViewProps & {
  /** The one Liquid Glass style the Package renders, from expo-glass-effect's `GlassStyle`. */
  glassEffectStyle?: "regular";
  tintColor?: ColorValue;
  isInteractive?: boolean;
  colorScheme?: "light" | "dark";
};

/** The calls the Package makes on the app's expo-glass-effect module, which the app passes in whole. */
export type GlassEffectModule = {
  GlassView: (props: GlassViewProps) => ReactNode;
  isGlassEffectAPIAvailable: () => boolean;
  isLiquidGlassAvailable: () => boolean;
};

/** A blur's tint, from expo-blur's `BlurTint`. The Package passes `light` or `dark` alone. */
type BlurTint =
  | "light"
  | "dark"
  | "default"
  | "extraLight"
  | "regular"
  | "prominent"
  | "systemUltraThinMaterial"
  | "systemThinMaterial"
  | "systemMaterial"
  | "systemThickMaterial"
  | "systemChromeMaterial"
  | "systemUltraThinMaterialLight"
  | "systemThinMaterialLight"
  | "systemMaterialLight"
  | "systemThickMaterialLight"
  | "systemChromeMaterialLight"
  | "systemUltraThinMaterialDark"
  | "systemThinMaterialDark"
  | "systemMaterialDark"
  | "systemThickMaterialDark"
  | "systemChromeMaterialDark";

/**
 * The props of expo-blur's `BlurView` that the Package passes, as wide as the SDK takes each: the
 * class's props are read back, so a narrower type would not fit the SDK.
 */
export type BlurViewProps = ViewProps & {
  intensity?: number;
  tint?: BlurTint;
};

/** The calls the Package makes on the app's expo-blur module, which the app passes in whole. */
export type BlurModule = {
  /** A class in expo-blur, so a component type rather than a function. */
  BlurView: ComponentType<BlurViewProps>;
};

/** An SF Symbol's weight, from expo-symbols' `SymbolWeight`. */
export type SymbolWeight =
  | "unspecified"
  | "ultraLight"
  | "thin"
  | "light"
  | "regular"
  | "medium"
  | "semibold"
  | "bold"
  | "heavy"
  | "black";

/**
 * A Material Symbols font for one weight on Android, from expo-symbols' `AndroidSymbolWeight`, such as
 * the one `expo-symbols/androidWeights/bold` exports.
 */
type AndroidSymbolWeight = {
  /** The font's name, such as `MaterialSymbols_700Bold`. */
  name: string;
  /** The font file's asset, as `require` returns it. */
  font: number;
};

/**
 * The props of expo-symbols' `SymbolView` that the Package passes, as wide as the SDK takes each, so
 * the SDK's own props fit them. The Package passes a name and one weight.
 */
export type SymbolViewProps = {
  /** An SF Symbol name, such as `chevron.left`. */
  name: string | { ios?: string; android?: string; web?: string };
  size?: number;
  weight?: SymbolWeight | { ios: SymbolWeight; android: AndroidSymbolWeight };
  tintColor?: ColorValue;
};

/** The calls the Package makes on the app's expo-symbols module, which the app passes in whole. */
export type SymbolsModule = {
  SymbolView: BivariantComponent<SymbolViewProps>;
};

/** A route param's value, from expo-router's `UnknownInputParams`. */
type HrefParam = string | number | undefined | null | (string | number)[];

/** A route, as expo-router's `Href` takes one: a path, or a pathname with its params. */
export type UiHref = string | { pathname: string; params?: Record<string, HrefParam> };

/** The app's words for the alert buttons: the Package ships no language. */
export type AlertLabels = {
  /** The button of a notice. */
  done: string;
  /** The button of a confirm that backs out. */
  cancel: string;
  /** The button of a confirm that acts. */
  confirm: string;
};

/**
 * The app's `onError`, such as `error-reporting`'s `captureException`. A handler typed with the
 * app's own `Operation` fits once that union includes `UiOperation`.
 */
export type UiErrorHandler = (cause: unknown, context: { operation: UiOperation }) => void;

/**
 * `onError` as `UiProvider` holds it: `useGuardedWrite` hands it the app's own write name beside a
 * `UiOperation`. Checked both ways, so the app's `UiErrorHandler` fits.
 */
export type ReportError = {
  bivarianceHack(cause: unknown, context: { operation: string }): void;
}["bivarianceHack"];

/** The calls the Package makes on the app's expo-router `router`. */
export type UiRouter = {
  canGoBack: () => boolean;
  back: () => void;
  /** A method, checked both ways, so a router typed by the app's own routes fits. */
  replace(href: UiHref): void;
};
