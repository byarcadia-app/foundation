import { Haptics } from "@byarcadia-app/haptics";
import { Button as Button$1, ButtonRootProps, ThemeColor } from "heroui-native";
import { ColorValue, GestureResponderEvent, View, ViewProps } from "react-native";
import { ReactElement, ReactNode, RefObject } from "react";
import "react-native-keyboard-controller";
import { SharedValue } from "react-native-reanimated";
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
/** The shape of a screen, which picks its insets: the README's ScreenLayout section has the table. */
type ScreenPadding = "tabbed" | "standalone" | "pager" | "step";
/**
 * `flow` is a row above the content, which starts below it. `floating` lies over the content, which
 * reserves the header's measured height instead and runs under the chrome as it scrolls.
 */
type ScreenHeaderMode = "flow" | "floating";
/**
 * A floating header only where the scaffold renders the scroll view: under `"child"` it cannot
 * reserve the header's height inside the child's, so the content would never pass under it.
 */
type ScreenScrolling = {
  /** `false` for a screen that must not move, such as a pager or a centred empty state. */
  scrolls?: boolean;
  /** `flow` by default; `floating` only where the content passes under the chrome. */
  headerMode?: ScreenHeaderMode;
} | {
  /** The content is itself a scroll view and carries `screenContentClasses`. */
  scrolls: "child";
  headerMode?: "flow";
};
type ScreenLayoutProps = ScreenScrolling & {
  children: ReactNode;
  /** Required: a default sized for one shape is wrong on every other, in silence. */
  padding: ScreenPadding;
  /** Pinned above the content and outside the scroll area: a progress bar, a back header. */
  header?: ReactNode;
  /** Takes the content's vertical scroll offset, for a header that reacts to it. */
  scrollOffset?: SharedValue<number>;
  /** The block holding a field and what belongs to it, kept whole above the lifted footer. */
  keyboardBlock?: RefObject<View | null>;
  /** Pinned below the content, outside the scroll area, riding the keyboard: a CTA. */
  footer?: ReactNode;
  /** Floating chrome at the bottom right, above every other slot. */
  fab?: ReactNode;
  /** A layer behind the content, which scrolls over it: the app's glow or scene. */
  background?: ReactNode;
  className?: string;
  contentContainerClassName?: string;
  /** Merged over the footer's gutter, never its inset: `*-safe-*` classes do not merge. */
  footerClassName?: string;
  testID?: string;
};
/**
 * The content padding of a shape. The scaffold puts it on its own content; a child that is itself
 * the scroll view (`scrolls="child"`) carries it on its content container.
 */
export declare function screenContentClasses(padding: ScreenPadding, { flowHeader, footer }?: {
  flowHeader?: boolean;
  footer?: boolean;
}): string;
/**
 * A screen's frame: its insets per shape, the keyboard, a footer that rides it, a flow or floating
 * header, a FAB and a background. The README's ScreenLayout section holds the shapes and the traps.
 */
export declare function ScreenLayout({ children, padding, scrolls, header, headerMode, scrollOffset, keyboardBlock, footer, fab, background, className, contentContainerClassName, footerClassName, testID }: ScreenLayoutProps): ReactNode;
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
/** The points a field inside `ScreenLayout`'s `keyboardBlock` gives up while the keyboard is up. */
export declare function useKeyboardSqueeze(): SharedValue<number>;
/** Whether Liquid Glass renders now, so the app's own chrome chooses its path as `IconButton` does. */
export declare function useLiquidGlass(): boolean;
export type { BackHeaderProps, ButtonProps, GlassChromeDiscProps, GlassEffectModule, GlassEffectStyle, GlassViewProps, IconButtonProps, IconButtonSize, IconButtonVariant, IconSymbolProps, ScreenLayoutProps, ScreenPadding, SymbolViewProps, SymbolWeight, SymbolsModule, UiHref, UiLabels, UiProviderProps, UiRouter };