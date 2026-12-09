import { ScrollHandlerProcessed, SharedValue, WithTimingConfig } from "react-native-reanimated";
import { ComponentType, ReactElement, ReactNode, RefObject } from "react";
import { ColorValue, GestureResponderEvent, ViewInstance, ViewProps } from "react-native";
import { ThemeName } from "uniwind";
import { Button as Button$1, ButtonRootProps, ThemeColor } from "heroui-native";
import "react-native-keyboard-controller";
/**
 * Carries a change to Reduce Motion after launch to Reanimated, which reads it once. It mounts
 * `ReducedMotionConfig` only while the setting differs from its launch value: a mounted one warns
 * on every development launch.
 */
export declare function ReduceMotionBridge(): ReactElement | null;
/**
 * Whether the system asks to reduce motion, live. Reanimated's `useReducedMotion` is the value at
 * launch and never changes, so it only seeds a mount before the system's first answer.
 */
export declare function useReduceMotion(): boolean;
/**
 * Whether iOS asks to reduce transparency, live; `false` on Android. A mount before iOS's first
 * answer starts at `false`: a one-frame flash costs a person who wants the effect nothing.
 */
export declare function useReduceTransparency(): boolean;
/**
 * A component type whose props are checked both ways, so an app's module fits where the SDK types a
 * prop narrower than the Package passes it, as expo-symbols types `name` as its SF Symbol union.
 */
type BivariantComponent<Props> = {
  bivarianceHack(props: Props): ReactNode;
}["bivarianceHack"];
/** The props the Package passes to expo-glass-effect's `GlassView`. */
type GlassViewProps = ViewProps & {
  /** The one Liquid Glass style the Package renders, from expo-glass-effect's `GlassStyle`. */
  glassEffectStyle?: "regular";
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
/** A blur's tint, from expo-blur's `BlurTint`. The Package passes `light` or `dark` alone. */
type BlurTint = "light" | "dark" | "default" | "extraLight" | "regular" | "prominent" | "systemUltraThinMaterial" | "systemThinMaterial" | "systemMaterial" | "systemThickMaterial" | "systemChromeMaterial" | "systemUltraThinMaterialLight" | "systemThinMaterialLight" | "systemMaterialLight" | "systemThickMaterialLight" | "systemChromeMaterialLight" | "systemUltraThinMaterialDark" | "systemThinMaterialDark" | "systemMaterialDark" | "systemThickMaterialDark" | "systemChromeMaterialDark";
/**
 * The props of expo-blur's `BlurView` that the Package passes, as wide as the SDK takes each: the
 * class's props are read back, so a narrower type would not fit the SDK.
 */
type BlurViewProps = ViewProps & {
  intensity?: number;
  tint?: BlurTint;
};
/** The calls the Package makes on the app's expo-blur module, which the app passes in whole. */
type BlurModule = {
  /** A class in expo-blur, so a component type rather than a function. */
  BlurView: ComponentType<BlurViewProps>;
};
/** An SF Symbol's weight, from expo-symbols' `SymbolWeight`. */
type SymbolWeight = "unspecified" | "ultraLight" | "thin" | "light" | "regular" | "medium" | "semibold" | "bold" | "heavy" | "black";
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
    android: AndroidSymbolWeight;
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
  params?: Record<string, HrefParam>;
};
/** The app's words for the alert buttons: the Package ships no language. */
type AlertLabels = {
  /** The button of a notice. */
  done: string;
  /** The button of a confirm that backs out. */
  cancel: string;
  /** The button of a confirm that acts. */
  confirm: string;
};
/**
 * The app's `onError`, such as `error-reporting`'s `captureException`. Checked both ways, so a
 * handler typed with the app's own union of operations fits where the Package passes a string.
 */
type UiErrorHandler = {
  bivarianceHack(cause: unknown, context: {
    operation: string;
  }): void;
}["bivarianceHack"];
/** The calls the Package makes on the app's expo-router `router`. */
type UiRouter = {
  canGoBack: () => boolean;
  back: () => void;
  /** A method, checked both ways, so a router typed by the app's own routes fits. */
  replace(href: UiHref): void;
};
type NoticeContent = {
  title: string;
  message?: string;
  /** Replaces the label of the one button. */
  dismissText?: string;
  onDismiss?: () => void;
};
type ConfirmContent = NoticeContent & {
  /** Replaces the label of the button that acts. */
  confirmText?: string;
  /** Synchronous: a rejected promise here reports nothing. Do the async work in the caller. */
  onConfirm?: () => void;
};
/** Native rather than HeroUI's `Dialog`: it is the system's own alert, which VoiceOver already reads. */
export declare function showNotice({ title, message, dismissText, onDismiss }: NoticeContent, labels: AlertLabels): void;
/** `confirmText` is always the button that acts, drawn as destructive. */
export declare function showDestructiveConfirm({ title, message, dismissText, onDismiss, confirmText, onConfirm }: ConfirmContent, labels: AlertLabels): void;
type Alerts = {
  showNotice: (content: NoticeContent) => void;
  showDestructiveConfirm: (content: ConfirmContent) => void;
};
/** The two alerts with the labels `UiProvider` holds; it throws outside the provider. */
export declare function useAlerts(): Alerts;
/** `icon` for close or back chrome, `fab` for a floating action button. */
type IconButtonSize = "icon" | "fab";
/**
 * `accent` tints the glass and fills the fallback with the accent colour. `plain` is a bare glyph
 * with no glass, legible only on the background or on a `ScrollHeader`'s band, never over content.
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
export declare function IconButton({ icon, iconWeight, size, variant, isDisabled, accessibilityLabel, onPress, className, testID }: IconButtonProps): ReactNode;
/**
 * `default` is untinted glass behind a hairline with the label in the accent colour; `accent` tints
 * the glass with the accent and fills the fallback with it.
 */
type CapsuleButtonVariant = "default" | "accent";
type CapsuleButtonProps = {
  /** The button's whole content, and what VoiceOver reads unless `accessibilityLabel` is given. */
  label: string;
  variant?: CapsuleButtonVariant;
  isDisabled?: boolean;
  /** Overrides `label` for VoiceOver. */
  accessibilityLabel?: string;
  onPress?: () => void;
  className?: string;
  testID?: string;
};
/**
 * A text button in a capsule on iOS 26 Liquid Glass, for chrome such as a "Now" that brings a view
 * back to the present. Where glass cannot render it is HeroUI's `Button`, as `IconButton` is.
 */
export declare function CapsuleButton({ label, variant, isDisabled, accessibilityLabel, onPress, className, testID }: CapsuleButtonProps): ReactNode;
type BackHeaderProps = {
  /** An SF Symbol name; `xmark` with the `default` variant closes a surface instead. */
  icon?: string;
  /** `plain` is a bare glyph on the background, never over content. */
  variant?: IconButtonVariant;
  /** Where the press goes when nothing is under the screen. */
  fallbackHref?: UiHref;
  /** Required: nothing else describes an icon-only button. */
  accessibilityLabel: string;
  testID?: string;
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
export declare function BackHeader({ icon, variant, fallbackHref, accessibilityLabel, testID, onPress, side, children }: BackHeaderProps): ReactNode;
type ButtonProps = ButtonRootProps & {
  /** A function only: HeroUI's prop also admits a Reanimated `SharedValue`, which nothing can call. */
  onPress?: (event: GestureResponderEvent) => void;
};
/**
 * HeroUI's `Button` with the provider's light haptic and `pressFeedback` on each press. A disabled
 * button takes no press, so it plays none. `IconButton` plays its own.
 */
export declare const Button: ((props: ButtonProps) => ReactNode) & {
  Label: typeof Button$1.Label;
};
/** The choices a picker offers, in its order. `system` is no choice: the scheme follows the system. */
export declare const COLOR_SCHEMES: readonly ["system", "light", "dark"];
type ColorScheme = (typeof COLOR_SCHEMES)[number];
/** Where the app keeps the person's choice. */
type ColorSchemeStorage = {
  read: () => ColorScheme;
  write: (scheme: ColorScheme) => void;
};
type ColorSchemeControls = {
  /** Paints the stored choice; call it once, at module scope in the root layout. */
  applyStoredColorScheme: () => void;
  /** The colour scheme, live, from Uniwind. */
  useColorScheme: () => {
    /** The theme painted: under `system`, the system's scheme. */
    colorScheme: ThemeName;
    /** The person's choice, `system` included: what a picker ticks. */
    selectedScheme: ThemeName | "system";
    isDark: boolean;
    /** Stores the choice, then paints it. */
    setColorScheme: (scheme: ColorScheme) => void;
  };
};
export declare function createColorScheme(storage: ColorSchemeStorage): ColorSchemeControls;
/**
 * The calls the Package makes on the app's expo-haptics module, which the app passes in whole.
 * Methods are checked both ways, so the SDK's calls fit though they take optional enums, not
 * strings.
 */
type HapticsModule = {
  ImpactFeedbackStyle: {
    readonly Light: string;
    readonly Medium: string;
    readonly Heavy: string;
  };
  NotificationFeedbackType: {
    readonly Success: string;
    readonly Warning: string;
    readonly Error: string;
  };
  impactAsync(style?: string): Promise<void>;
  notificationAsync(type?: string): Promise<void>;
  selectionAsync(): Promise<void>;
};
type HapticsConfig = {
  /** The app's module: `import * as Haptics from "expo-haptics"`. */
  haptics: HapticsModule;
  /** Reads the app's haptics switch, at each call. */
  isEnabled: () => boolean;
  /** Called with each haptic the SDK rejects; without it, a rejection is dropped. */
  onError?: (cause: unknown, context: {
    operation: HapticsOperation;
  }) => void;
};
/** Each call plays its haptic while the switch is on, and returns at once. */
type Haptics = {
  light: () => void;
  medium: () => void;
  heavy: () => void;
  success: () => void;
  warning: () => void;
  error: () => void;
  selection: () => void;
};
/** The call whose haptic expo-haptics rejected, as on a build without its native module. */
type HapticsOperation = keyof Haptics;
/** Plays expo-haptics' feedback behind the app's own switch, read at each call. */
export declare function createHaptics(config: HapticsConfig): Haptics;
type FirstRunGateProps = {
  /** The app's read of its first-run flag, such as onboarding done. Synchronous, read once. */
  isComplete: () => boolean;
  /** Where a first launch goes, such as the first onboarding step. */
  firstRunHref: UiHref;
  /** Where every later launch goes, such as the tabs. */
  homeHref: UiHref;
};
/**
 * The first-run gate: render it as the index route, not as a wrapper in the root layout, which
 * would hold the splash screen. It reads the flag once and queues its replace in a layout effect;
 * expo-router runs its queue in an effect, so the replace lands after the first commit.
 */
export declare function FirstRunGate({ isComplete, firstRunHref, homeHref }: FirstRunGateProps): ReactNode;
/** What expo-router hands `redirectSystemPath`; `path` is often a whole URL, never parsed here. */
type SystemPathEvent = {
  path: string;
  initial: boolean;
};
type RedirectSystemPathConfig = {
  /** The app's read of its first-run flag. Called for each link, never subscribed. */
  isComplete: () => boolean;
  /** The route that renders `FirstRunGate`; a cold link before the first run goes here. */
  gateHref?: string;
};
/**
 * The guard for `+native-intent.tsx`: every URL from outside the app passes it, a plain launch too.
 * Before the first run a cold link goes to the gate, and a warm one is dropped, since the gate
 * would stack the first run over the screen on show.
 */
export declare function createRedirectSystemPath({ isComplete, gateHref }: RedirectSystemPathConfig): (event: SystemPathEvent) => string | null;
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
/**
 * Back, or home when nothing is under this screen: a deep link opens it alone in the stack, where
 * `back()` does nothing and a back button would be dead.
 */
export declare function goBackOrHome(router: UiRouter, homeHref?: UiHref): void;
/** `goBackOrHome` on the router `UiProvider` holds; it throws outside the provider. */
export declare function useGoBackOrHome(homeHref?: UiHref): () => void;
/** The press of every HeroUI pressable of the app, which HeroUI reads per component alone. */
type PressFeedback = {
  /** The scale while pressed, such as 0.97: the same depth at every width. */
  scale: number;
  /** Milliseconds to the scale and back. */
  duration: number;
  /** A Reanimated easing; HeroUI's `Easing.out(Easing.ease)` when absent. */
  easing?: NonNullable<WithTimingConfig["easing"]>;
};
/** The shape of a screen, which picks its insets: the README's ScreenLayout section has the table. */
type ScreenPadding = "tabbed" | "standalone" | "pager" | "step" | "sheet";
/**
 * `flow` is a row above the content, which starts below it. `floating` lies over the content, which
 * reserves the header's measured height instead and runs under the chrome as it scrolls.
 */
type ScreenHeaderMode = "flow" | "floating";
/** The scaffold's own scroll view, for a screen that opens scrolled to a point. */
type ScreenScrollRef = {
  /** Lands the content's point `y` under a floating header, or at the top under a flow one. */
  scrollTo: (target: {
    y: number;
    animated?: boolean;
  }) => void;
};
type ScreenScrolling = {
  /** The scaffold renders the scroll view: the default. */
  scrolls?: true;
  /** `flow` by default; `floating` where the content passes under the chrome. */
  headerMode?: ScreenHeaderMode;
  /** Takes the scaffold's scroll view, once it mounts. */
  scrollRef?: RefObject<ScreenScrollRef | null>;
  /** The content's size on each change, such as the moment the point to scroll to exists. */
  onContentSizeChange?: (width: number, height: number) => void;
} | {
  /** For a screen that must not move, such as a pager or a centred empty state. */
  scrolls: false;
  headerMode?: ScreenHeaderMode;
} | {
  /** The content is itself a scroll view, with `screenContentClasses` and `useScreenScroll`. */
  scrolls: "child";
  headerMode?: ScreenHeaderMode;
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
  keyboardBlock?: RefObject<ViewInstance | null>;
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
export declare function ScreenLayout(props: ScreenLayoutProps): ReactNode;
/** What a `scrolls="child"` `ScreenLayout` hands the scroll view it holds. */
type ScreenScroll = {
  /** For the `onScroll` of an `Animated.ScrollView` or `Animated.FlatList`. */
  onScroll: ScrollHandlerProcessed;
  /** For its content container: a floating header's measured height, once measured. */
  headerReserve: {
    paddingTop: number;
  } | undefined;
};
/** What a `scrolls="child"` `ScreenLayout` hands its scroll view; it throws anywhere else. */
export declare function useScreenScroll(): ScreenScroll;
/** The title and what goes with it: a header takes the title with them, or none of them. */
type ScrollHeaderTitleProps = {
  /** Centred on the frame, on one line, arriving with the band. */
  title: string;
  /** What VoiceOver reads for the title in place of `title`, such as "Warsaw, change place". */
  titleAccessibilityLabel?: string;
  titleTestID?: string;
  /** Makes the title a button, such as one that opens a picker. */
  onTitlePress?: () => void;
  /** Told each time the title takes over from the screen's own large title, or gives it back. */
  onTitleArrivedChange?: (hasArrived: boolean) => void;
  /** Where the title starts to arrive, such as the large title's bottom edge; 0 by default. */
  titleArrivalOffset?: number;
};
type ScrollHeaderProps = {
  /** The row: a `BackHeader`, or the screen's own row of buttons. */
  children?: ReactNode;
} & (ScrollHeaderTitleProps | { [Key in keyof ScrollHeaderTitleProps]?: never; });
/**
 * The header of a floating `ScreenLayout`: a blur band that fades in as content scrolls under it,
 * ended by a hairline, and a title that arrives with it over the row.
 */
export declare function ScrollHeader({ title, titleAccessibilityLabel, titleTestID, onTitlePress, onTitleArrivedChange, titleArrivalOffset, children }: ScrollHeaderProps): ReactNode;
type UiProviderProps = {
  /** The app's haptics, from `createHaptics`: every button plays behind the app's own switch. */
  haptics: Haptics;
  /** The app's module: `import * as GlassEffect from "expo-glass-effect"`. */
  glassEffect: GlassEffectModule;
  /** The app's module: `import * as Symbols from "expo-symbols"`. */
  symbols: SymbolsModule;
  /** The app's module, `import * as Blur from "expo-blur"`, for `ScrollHeader`'s band alone. */
  blur?: BlurModule;
  /** The app's expo-router `router`. */
  router: UiRouter;
  /** The app's words for the alert buttons, such as its translations of "Done". */
  labels: AlertLabels;
  /**
   * Told of a failure the Package catches, such as a write `useGuardedWrite` guards; the shape of
   * `error-reporting`'s `captureException`, so the app passes it straight in.
   */
  onError?: UiErrorHandler;
  /** The press of the Package's HeroUI pressables; HeroUI's own when absent, native on glass. */
  pressFeedback?: PressFeedback;
  children?: ReactNode;
};
/** Hands the app's haptics, modules and router to every component of the Package. */
export declare function UiProvider({ haptics, glassEffect, symbols, blur, router, labels, onError, pressFeedback, children }: UiProviderProps): ReactElement;
/**
 * One write in flight per hook instance, not per screen, and one door for what a failed one reports
 * and shows. The guard is a ref, not state: only a ref closes the frame in which two taps both see
 * the render before `isDisabled` lands. A throw from `onError` is rethrown later; the notice shows.
 */
export declare function useGuardedWrite(operation: string, notice: Required<Pick<NoticeContent, "title" | "message">>): (write: () => Promise<void>) => Promise<void>;
/** The points a field inside `ScreenLayout`'s `keyboardBlock` gives up while the keyboard is up. */
export declare function useKeyboardSqueeze(): SharedValue<number>;
/** Whether Liquid Glass renders now, so the app's own chrome chooses its path as `IconButton` does. */
export declare function useLiquidGlass(): boolean;
export type { AlertLabels, Alerts, BackHeaderProps, BlurModule, BlurViewProps, ButtonProps, CapsuleButtonProps, CapsuleButtonVariant, ColorScheme, ColorSchemeControls, ColorSchemeStorage, ConfirmContent, FirstRunGateProps, GlassChromeDiscProps, GlassEffectModule, GlassViewProps, Haptics, HapticsConfig, HapticsModule, HapticsOperation, IconButtonProps, IconButtonSize, IconButtonVariant, IconSymbolProps, NoticeContent, PressFeedback, RedirectSystemPathConfig, ScreenLayoutProps, ScreenPadding, ScreenScroll, ScreenScrollRef, ScrollHeaderProps, SymbolViewProps, SymbolWeight, SymbolsModule, SystemPathEvent, UiErrorHandler, UiHref, UiProviderProps, UiRouter };