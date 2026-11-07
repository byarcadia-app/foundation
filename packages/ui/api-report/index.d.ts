import { Haptics } from "@byarcadia-app/haptics";
import { Button as Button$1, ButtonRootProps, ThemeColor } from "heroui-native";
import { ColorValue, GestureResponderEvent, ViewProps } from "react-native";
import { ReactElement, ReactNode } from "react";
export * from "@byarcadia-app/accessibility";
export * from "@byarcadia-app/color-scheme";
export * from "@byarcadia-app/haptics";
/**
 * A component type whose props are checked both ways, so an app's module fits where the SDK types a
 * prop narrower than the Package passes it, as expo-symbols types `name` as its SF Symbol union.
 */
type BivariantComponent<Props> = {
  bivarianceHack(props: Props): ReactNode;
}["bivarianceHack"];
/** The Liquid Glass styles the Package renders, from expo-glass-effect's `GlassStyle`. */
type GlassEffectStyle = "regular" | "clear";
/** The props the Package passes to expo-glass-effect's `GlassView`. */
type GlassViewProps = ViewProps & {
  glassEffectStyle?: GlassEffectStyle;
  tintColor?: ColorValue;
  isInteractive?: boolean;
  colorScheme?: "light" | "dark";
};
/** The calls the Package makes on the app's expo-glass-effect module, which the app passes in whole. */
type GlassEffectModule = {
  GlassView: (props: GlassViewProps) => ReactNode;
  isGlassEffectAPIAvailable: () => boolean;
  isLiquidGlassAvailable: () => boolean;
};
/** An SF Symbol's weight, from expo-symbols' `SymbolWeight`. */
type SymbolWeight = "unspecified" | "ultraLight" | "thin" | "light" | "regular" | "medium" | "semibold" | "bold" | "heavy" | "black";
/**
 * The props of expo-symbols' `SymbolView` that the Package passes, as wide as the SDK takes each, so
 * the SDK's own props fit them. The Package passes a name and one weight.
 */
type SymbolViewProps = {
  /** An SF Symbol name, such as `chevron.left`. */
  name: string | {
    ios?: string;
    android?: string;
    web?: string;
  };
  size?: number;
  weight?: SymbolWeight | {
    ios: SymbolWeight;
    android: string;
  };
  tintColor?: ColorValue;
};
/** The calls the Package makes on the app's expo-symbols module, which the app passes in whole. */
type SymbolsModule = {
  SymbolView: BivariantComponent<SymbolViewProps>;
};
/** A route param's value, from expo-router's `UnknownInputParams`. */
type HrefParam = string | number | undefined | null | (string | number)[];
/** A route, as expo-router's `Href` takes one: a path, or a pathname with its params. */
type UiHref = string | {
  pathname: string;
  params?: {
    [param: string]: HrefParam;
  };
};
/** The calls the Package makes on the app's expo-router `router`. */
type UiRouter = {
  canGoBack: () => boolean;
  back: () => void;
  /** A method, checked both ways, so a router typed by the app's own routes fits. */
  replace(href: UiHref): void;
};
/** The copy a component shows, in the app's language. */
type UiLabels = {
  /** The accessibility label of a back button. */
  goBack: string;
};
/** `icon` for close or back chrome, `fab` for a floating action button. */
type IconButtonSize = "icon" | "fab";
/**
 * `accent` tints the glass and fills the fallback with the accent colour. `plain` is a bare glyph
 * with no glass, legible only on the background, never over content.
 */
type IconButtonVariant = "default" | "accent" | "plain";
type GlassChromeDiscProps = {
  size?: IconButtonSize;
};
/**
 * The glass disc alone, behind chrome that must own its outer node, such as a menu trigger that
 * measures its child. Where glass cannot render, it draws the surface behind a hairline.
 */
export declare function GlassChromeDisc({ size }: GlassChromeDiscProps): ReactNode;
type IconButtonProps = {
  /** An SF Symbol name: the icon is the button's whole content. */
  icon: string;
  iconWeight?: SymbolWeight;
  size?: IconButtonSize;
  variant?: IconButtonVariant;
  /** Overrides the default, `regular`; `clear` suits a FAB over rich content. */
  glassEffectStyle?: GlassEffectStyle;
  /** `false` forces the fallback where glass renders, to compare the two paths. */
  useGlass?: boolean;
  /** `false` plays no haptic on a press. */
  withHaptics?: boolean;
  isDisabled?: boolean;
  /** Required: nothing else describes an icon-only button. */
  accessibilityLabel: string;
  onPress?: () => void;
  className?: string;
  testID?: string;
};
/**
 * An icon-only button on iOS 26 Liquid Glass. Below iOS 26 `GlassView` renders a transparent view,
 * so where glass cannot render the button is HeroUI's `Button`.
 */
export declare function IconButton({ icon, iconWeight, size, variant, glassEffectStyle, useGlass, withHaptics, isDisabled, accessibilityLabel, onPress, className, testID }: IconButtonProps): ReactNode;
type BackHeaderProps = {
  /** An SF Symbol name; `xmark` with the `default` variant closes a surface instead. */
  icon?: string;
  /** `plain` is a bare glyph on the background, never over content. */
  variant?: IconButtonVariant;
  /** Where the press goes when nothing is under the screen. */
  fallbackHref?: UiHref;
  /** Overrides the provider's `labels.goBack`. */
  accessibilityLabel?: string;
  /** Replaces the router's back, where back is not a pop, such as a mode of the screen under it. */
  onPress?: () => void;
} & ({
  side?: "start";
  /** The slot opposite the button, such as a step counter or an action. */
  children?: ReactNode;
} | {
  /** The end corner, to close a surface from the right; it takes no slot. */
  side: "end";
  children?: never;
});
/** The row above a standalone screen: the back chevron, and whatever the screen puts opposite it. */
export declare function BackHeader({ icon, variant, fallbackHref, accessibilityLabel, onPress, side, children }: BackHeaderProps): ReactNode;
type ButtonProps = ButtonRootProps & {
  /** A function only: HeroUI's prop also admits a Reanimated `SharedValue`, which nothing can call. */
  onPress?: (event: GestureResponderEvent) => void;
};
/**
 * HeroUI's `Button`, its props untouched, with the provider's light haptic on each press. A disabled
 * button takes no press, so it plays none. `IconButton` plays its own.
 */
export declare const Button: ((props: ButtonProps) => ReactNode) & {
  Label: typeof Button$1.Label;
};
type IconSymbolProps = {
  /** An SF Symbol name, such as `chevron.left`. */
  name: string;
  /** The point size; the symbol scales to it natively, with no layout box around it. */
  size?: number;
  weight?: SymbolWeight;
  /** A HeroUI theme colour, never a raw one: the tint follows the theme and its colour scheme. */
  color?: ThemeColor;
};
/**
 * An SF Symbol from the app's expo-symbols, tinted with a theme colour. `tintColor` is a native prop
 * no class reaches, so it takes the value `useThemeColor` reads.
 */
export declare function IconSymbol({ name, size, weight, color }: IconSymbolProps): ReactNode;
type UiProviderProps = {
  /** The app's haptics, from `createHaptics`: every button plays behind the app's own switch. */
  haptics: Haptics;
  /** The app's module: `import * as GlassEffect from "expo-glass-effect"`. */
  glassEffect: GlassEffectModule;
  /** The app's module: `import * as Symbols from "expo-symbols"`. */
  symbols: SymbolsModule;
  /** The app's expo-router `router`. */
  router: UiRouter;
  labels: UiLabels;
  children?: ReactNode;
};
/** Hands the app's modules, router and labels to every component of the Package. */
export declare function UiProvider({ haptics, glassEffect, symbols, router, labels, children }: UiProviderProps): ReactElement;
/** Whether Liquid Glass renders now, so the app's own chrome chooses its path as `IconButton` does. */
export declare function useLiquidGlass(): boolean;
export type { BackHeaderProps, ButtonProps, GlassChromeDiscProps, GlassEffectModule, GlassEffectStyle, GlassViewProps, IconButtonProps, IconButtonSize, IconButtonVariant, IconSymbolProps, SymbolViewProps, SymbolWeight, SymbolsModule, UiHref, UiLabels, UiProviderProps, UiRouter };