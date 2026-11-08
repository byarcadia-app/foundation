/*
 * The declarations of expo-glass-effect 57.0.3, expo-symbols 57.0.3, expo-haptics 57.0.3 and
 * expo-router 57.0.22's `router`, copied without their doc comments, with `SFSymbol` cut to three
 * names and `AndroidHaptics` to two; installing the SDKs would bring all of `expo`.
 */
import type { JSX, ReactNode, Ref } from "react";
import type { ColorValue, View, ViewProps } from "react-native";

type GlassStyle = "clear" | "regular" | "none";
type GlassEffectStyleConfig = { style: GlassStyle; animate?: boolean; animationDuration?: number };
type GlassColorScheme = "auto" | "light" | "dark";
type GlassViewProps = {
  glassEffectStyle?: GlassStyle | GlassEffectStyleConfig;
  tintColor?: ColorValue;
  isInteractive?: boolean;
  colorScheme?: GlassColorScheme;
  ref?: Ref<View>;
} & ViewProps;

declare function GlassView(props: GlassViewProps): JSX.Element;
declare function isLiquidGlassAvailable(): boolean;
declare function isGlassEffectAPIAvailable(): boolean;

/** `typeof GlassEffect` for `import * as GlassEffect from "expo-glass-effect"`. */
export type ExpoGlassEffect = {
  GlassView: typeof GlassView;
  isLiquidGlassAvailable: typeof isLiquidGlassAvailable;
  isGlassEffectAPIAvailable: typeof isGlassEffectAPIAvailable;
};

type SFSymbol = "checkmark" | "chevron.left" | "xmark";
type AndroidSymbol = "check" | "arrow_back" | "close";
type SymbolWeight =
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
type SymbolViewProps = {
  name: SFSymbol | { ios?: SFSymbol; android?: AndroidSymbol; web?: AndroidSymbol };
  fallback?: ReactNode;
  weight?: SymbolWeight | { ios: SymbolWeight; android: "normal" | "bold" };
  colors?: ColorValue | ColorValue[];
  size?: number;
  tintColor?: ColorValue;
} & ViewProps;

declare function SymbolView(props: SymbolViewProps): JSX.Element;

/** `typeof Symbols` for `import * as Symbols from "expo-symbols"`. */
export type ExpoSymbols = { SymbolView: typeof SymbolView };

type HrefObject = {
  pathname: string;
  params?: { [param: string]: string | number | undefined | null | (string | number)[] };
};
type NavigationOptions = { relativeToDirectory?: boolean; withAnchor?: boolean };

/** expo-router's `router` without typed routes, where `Href` is `string | HrefObject`. */
export type ExpoRouter = {
  back: () => void;
  canGoBack: () => boolean;
  replace: (href: string | HrefObject, options?: NavigationOptions) => void;
};

/** An app's typed routes, as `ExpoRouter.__routes` narrows `Href`. */
type TypedHref =
  | "/"
  | "/settings"
  | `./${string}`
  | `${string}:${string}`
  | { pathname: "/entries/[id]"; params: { id: string | number } };

/** expo-router's `router` in an app with typed routes. */
export type TypedExpoRouter = Omit<ExpoRouter, "replace"> & {
  replace: (href: TypedHref, options?: NavigationOptions) => void;
};

declare enum NotificationFeedbackType {
  Success = "success",
  Warning = "warning",
  Error = "error",
}

declare enum ImpactFeedbackStyle {
  Light = "light",
  Medium = "medium",
  Heavy = "heavy",
  Soft = "soft",
  Rigid = "rigid",
}

declare enum AndroidHaptics {
  Confirm = "confirm",
  Reject = "reject",
}

declare function notificationAsync(type?: NotificationFeedbackType): Promise<void>;
declare function impactAsync(style?: ImpactFeedbackStyle): Promise<void>;
declare function selectionAsync(): Promise<void>;
declare function performAndroidHapticsAsync(type: AndroidHaptics): Promise<void>;

/** `typeof Haptics` for `import * as Haptics from "expo-haptics"`. */
export type ExpoHaptics = {
  NotificationFeedbackType: typeof NotificationFeedbackType;
  ImpactFeedbackStyle: typeof ImpactFeedbackStyle;
  AndroidHaptics: typeof AndroidHaptics;
  notificationAsync: typeof notificationAsync;
  impactAsync: typeof impactAsync;
  selectionAsync: typeof selectionAsync;
  performAndroidHapticsAsync: typeof performAndroidHapticsAsync;
};
