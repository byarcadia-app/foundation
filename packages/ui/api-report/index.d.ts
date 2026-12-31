import { ComponentType, Context, ReactElement, ReactNode, RefObject } from "react";
import { ColorValue, GestureResponderEvent, LayoutChangeEvent, ScrollViewProps, TextProps, View, ViewInstance, ViewProps } from "react-native";
import * as z from "zod/mini";
import { AnimatedRef, ScrollHandlerProcessed, SharedValue, WithTimingConfig } from "react-native-reanimated";
import { Button as Button$1, ButtonRootProps, HeroUINativeConfig, ThemeColor, ToastComponentProps } from "heroui-native";
import { ThemeName } from "uniwind";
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
type HapticsOperation = `ui.haptics.${keyof Haptics}`;
/** Plays expo-haptics' feedback behind the app's own switch, read at each call. */
export declare function createHaptics(config: HapticsConfig): Haptics;
/**
 * Every `operation` the Package passes to an `onError`, as `ui.<unit>.<event>`: the export that
 * reports, then the app's callback without `on` (ADR 0007) or the call that failed.
 */
type UiOperation = HapticsOperation | "ui.acknowledgements.load" | "ui.reduceMotion.read" | "ui.reduceTransparency.read" | "ui.scrollHeader.titleArrivedChange" | "ui.openMail.unavailable" | "ui.openOutside.open" | "ui.helpSection.share" | "ui.languageRow.open" | "ui.swipePager.pageChange" | "ui.undoToast.undo" | "ui.usageSwitch.turnOn" | "ui.usageSwitch.turnOff";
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
 * The app's `onError`, such as `error-reporting`'s `captureException`. A handler typed with the
 * app's own `Operation` fits once that union includes `UiOperation`.
 */
type UiErrorHandler = (cause: unknown, context: {
  operation: UiOperation;
}) => void;
/** The calls the Package makes on the app's expo-router `router`. */
type UiRouter = {
  canGoBack: () => boolean;
  back: () => void;
  /** A method, checked both ways, so a router typed by the app's own routes fits. */
  replace(href: UiHref): void;
};
/** One work that ships inside the app, such as a package, a font or a data file, with its licence. */
type Acknowledgement = {
  name: string;
  /** Empty for a work that ships as a file, such as a city database. */
  versions: string[];
  /** The SPDX expression, such as `MIT` or `(MIT OR Apache-2.0)`. */
  licence: string;
  /** The copyright line of the text, without "Copyright"; `null` when the work names nobody. */
  holder: string | null;
  /** The index of the work's full text in `texts`. */
  text: number;
  /** The work ships no licence file, so its text is the licence's standard one. */
  standard: boolean;
};
/** The app's `licences.json`, as `bascripts licences` writes it: every work, and the texts they share. */
type Acknowledgements = {
  works: Acknowledgement[];
  texts: string[];
};
/** Parses `licences.json`; it refuses a work whose `text` points past `texts`. */
export declare const acknowledgementsSchema: z.ZodMiniType<Acknowledgements, Acknowledgements>;
/** A work the app is built on, shown on top of `FeaturedAcknowledgementsScreen`. */
type FeaturedWork = {
  /** The work's `name` in the list, such as `heroui-native`. */
  name: string;
  /** The name a person knows it by, such as "HeroUI Native", on every screen; `name` when absent. */
  label?: string;
};
type AcknowledgementsConfig = {
  /**
   * Returns the app's `licences.json` unparsed, called once, as the first screen opens: a dynamic
   * `import()` keeps a long list out of the app's start.
   */
  load: () => Promise<object>;
  /** The few works the app is built on, in the order `FeaturedAcknowledgementsScreen` shows them. */
  featured?: readonly FeaturedWork[];
  /**
   * Told once of a load that rejects or a list the schema refuses, with the operation
   * `ui.acknowledgements.load`; without it the error is rethrown on a later task.
   */
  onError?: UiErrorHandler;
};
/** Where the list stands: a failed one stays failed, since a list in the bundle fails the same way again. */
type AcknowledgementsState = {
  status: "loading";
} | {
  status: "loaded";
  acknowledgements: Acknowledgements;
} | {
  status: "failed";
};
/** The app's list, which the Acknowledgements screens take; it loads on the first screen that reads it. */
type AcknowledgementsSource = {
  featured: readonly FeaturedWork[];
  /** Where the list stands now. */
  read: () => AcknowledgementsState;
  /** Listens for the list to settle, and starts its load on the first call. */
  subscribe: (listener: () => void) => () => void;
};
/** The app's acknowledgements list, loaded once and parsed with `acknowledgementsSchema`. */
export declare function createAcknowledgements({ load, featured, onError }: AcknowledgementsConfig): AcknowledgementsSource;
/** A palette token, such as `--color-accent`. */
type PaletteToken = `--${string}`;
/**
 * The value of a palette token, such as `--color-accent`, for a native prop no class reaches: a
 * header's title colour, the tab bar's tint. It follows light and dark; `undefined` for a token
 * the theme does not set.
 */
export declare function usePaletteColor(token: PaletteToken): string | undefined;
/**
 * The values of several tokens, in their order, for a drawing such as an SVG. `tokens` is a
 * constant list declared once, outside the component: Uniwind hands back stale values for one
 * render when the list changes.
 */
export declare function usePaletteColors(tokens: readonly PaletteToken[]): (string | undefined)[];
/** How a `ScrollHeader`'s band ends: at a hairline under a blur, or in a fade with no line. */
type HeaderEdge = "hairline" | "soft";
/** The sheet's gutter, then the gap between the content's children, as whole literals. */
declare const CONTENT: {
  readonly base: "px-4 pt-2";
  readonly "14": "px-4 pt-2 gap-3.5";
  readonly "18": "px-4 pt-2 gap-[18px]";
  readonly "20": "px-4 pt-2 gap-5";
  readonly "22": "px-4 pt-2 gap-[22px]";
};
/** The points between a sheet's children; `base` keeps the layout's own gap. */
type SettingsSheetGap = keyof typeof CONTENT;
/** What a scroll view that is the content itself carries: the `sheet` gutter, bottom inset and top gap. */
export declare const settingsContentClasses = "px-4 pt-2 pb-safe-offset-8";
/** A sheet's parts that take classes, merged over ui's own with HeroUI's `cn`. */
type SettingsSheetClassNames = {
  /** The large title the sheet draws from `title`. */
  title?: string | undefined;
};
/** Where the title goes: drawn large by the sheet, or by the screen with the band's title alone. */
type SheetTitleSource = {
  /** The large title at the top of the content, which arrives small in the band. */
  title?: string;
  bandTitle?: never;
  classNames?: SettingsSheetClassNames;
} | {
  title?: never;
  /** The band's title, for a screen that draws its own large title. */
  bandTitle?: string;
  classNames?: never;
};
type SheetScrolling = (SheetTitleSource & {
  /** The sheet renders the scroll view: the default. */
  scrolls?: undefined;
  /** `base` by default. */
  gap?: SettingsSheetGap;
  /** The block holding a field and what belongs to it, kept whole above the keyboard. */
  keyboardBlock?: RefObject<ViewInstance | null>;
}) | {
  /** The content is itself the scroll view, with `settingsContentClasses` and its large title. */
  scrolls: "child";
  title?: never;
  /** The band's title, for the large title the content draws. */
  bandTitle?: string;
  classNames?: never;
  gap?: never;
  keyboardBlock?: never;
};
/** What the band holds: the ×, or on a pushed screen that asks for it an action in its place. */
type SheetControls = {
  /** VoiceOver's label of the ×, such as the app's "Close". */
  closeLabel: string;
  /** The ×, such as the app's `router.dismissTo("/")`. */
  onClose: () => void;
  /**
   * VoiceOver's label of the back chevron, which shows no text, such as "Back, Settings"; a
   * sheet without one draws no chevron. It goes back through `UiProvider`'s `router`.
   */
  backLabel?: string;
  end?: never;
} | {
  /** An action at the end of the band in place of the ×, such as "+" on a list. */
  end: ReactNode;
  /** Required: with no ×, the back chevron is the way out. */
  backLabel: string;
  closeLabel?: never;
  onClose?: never;
};
type SettingsSheetProps = SheetScrolling & SheetControls & {
  /** How the band ends; `UiProvider`'s `headerEdge` when absent. */
  headerEdge?: HeaderEdge;
  children: ReactNode;
};
type SettingsTitleProps = {
  title: string;
  /** Merged over the title's own classes. */
  className?: string | undefined;
};
/** The large title a screen of a `SettingsSheet` opens with. */
export declare function SettingsTitle({ title, className }: SettingsTitleProps): ReactNode;
/**
 * A screen of a page sheet such as Settings: the glass ×, on a push the glass ‹ too, and the title
 * in the band, which fades in as the content scrolls under it. A `scrolls: "child"` content reads
 * `useScreenScroll()` for its own scroll view.
 */
export declare function SettingsSheet({ title, bandTitle, classNames, backLabel, closeLabel, onClose, end, scrolls, gap, keyboardBlock, headerEdge, children }: SettingsSheetProps): ReactNode;
/** The app's words for a work, which every Acknowledgements screen shows. */
type AcknowledgementsLabels = {
  /** A work's credit, such as "© Meta Platforms, Inc. · MIT"; a work that names nobody shows its licence alone. */
  credit: (holder: string, licence: string) => string;
  /** A work's versions, such as "Versions 0.81.0, 0.83.2", in the app's plural. */
  versions: (versions: readonly string[]) => string;
};
/** The sheet an Acknowledgements screen draws its content in, as `SettingsSheet` takes it. */
type AcknowledgementsSheetProps = Pick<SettingsSheetProps, "closeLabel" | "onClose" | "backLabel">;
/**
 * What a `scrolls="child"` `ScreenLayout` hands the scroll view it holds, to spread on an
 * `Animated.ScrollView` or `Animated.FlatList`.
 */
type ScreenScroll = {
  onScroll: ScrollHandlerProcessed;
  /** Returns the offset to rest as another scroll view mounts, which sends no `onScroll`. */
  onLayout: (event: LayoutChangeEvent) => void;
  /** A floating header's measured height and the side insets. */
  contentContainerStyle: {
    paddingTop?: number;
    marginLeft?: number;
    marginRight?: number;
  } | undefined;
  /** The shape's padding and the layout's `contentContainerClassName`. */
  contentContainerClassName: string;
  /** `automatic` under a native header, which collapses a large title; `never` elsewhere. */
  contentInsetAdjustmentBehavior: "automatic" | "never";
  /** Room under the content while a toast stands over it. */
  contentInset?: {
    bottom: number;
  };
  /** Ends the scroll view at the footer's top edge. */
  style?: {
    marginBottom: number;
  };
  /** The layout's own. */
  className?: string;
  /** The layout's own. */
  testID?: string;
};
/** What a `scrolls="child"` `ScreenLayout` hands its scroll view; it throws anywhere else. */
export declare function useScreenScroll(): ScreenScroll;
/** What an app's frame passes to the scroll view an Acknowledgements content renders. */
type AcknowledgementsScrollProps = Pick<ScrollViewProps, "contentContainerStyle" | "contentInsetAdjustmentBehavior" | "scrollEventThrottle" | "showsVerticalScrollIndicator" | "testID"> & {
  /** A plain handler, or a Reanimated one, such as `useScreenScroll()`'s. */
  onScroll?: ScrollViewProps["onScroll"] | ScreenScroll["onScroll"];
  /** The scroll view's own classes, such as a sheet's colour. */
  className?: string;
  /** The content container's classes: the frame's gutter, top gap and bottom inset. */
  contentContainerClassName?: string;
};
/** The parts of the featured content that take classes, merged over ui's own with HeroUI's `cn`. */
type FeaturedAcknowledgementsContentClassNames = {
  /** A card of rows. */
  card?: string | undefined;
  /** The hairline between two rows. */
  separator?: string | undefined;
  /** A row itself; an `active:` class holds while it is pressed. */
  row?: string | undefined;
  /** A row's name, or its label. */
  rowName?: string | undefined;
  /** A row's credit, with its versions. */
  rowCredit?: string | undefined;
};
/**
 * The parts of the full list that take classes. Its one card is drawn a slice per row, so `card`
 * goes on every slice and what rounds an end of the card goes on `cardTop` or `cardBottom`.
 */
type AcknowledgementsContentClassNames = FeaturedAcknowledgementsContentClassNames & {
  /** The first row's slice, over `card`. */
  cardTop?: string | undefined;
  /** The last row's slice, over `card`. */
  cardBottom?: string | undefined;
};
type AcknowledgementsContentProps = AcknowledgementsScrollProps & {
  classNames?: AcknowledgementsContentClassNames;
  /** The app's list, from `createAcknowledgements`. */
  acknowledgements: AcknowledgementsSource;
  /** Over the list, scrolling with it, such as the app's large title. */
  header?: ReactNode;
  /** Under the list, such as what a row opens. */
  note?: string;
  /** At the end of each row, in place of HeroUI's chevron, such as an `IconSymbol` of the app's. */
  chevron?: ReactNode;
  labels: AcknowledgementsLabels;
  /** A row's tap, with the `entry` param `LicenceContent` reads back, such as `router.navigate`'s. */
  onOpenLicence: (entry: string) => void;
};
/**
 * Every work that ships inside the app, each row opening its licence: the list alone, which is its
 * own scroll view, for a frame of the app's own.
 */
export declare function AcknowledgementsContent({ acknowledgements, header, note, labels, classNames, chevron, onOpenLicence, ...scroll }: AcknowledgementsContentProps): ReactNode;
type FeaturedAcknowledgementsContentProps = AcknowledgementsScrollProps & {
  classNames?: FeaturedAcknowledgementsContentClassNames;
  /** The app's list, from `createAcknowledgements`, with its `featured` works. */
  acknowledgements: AcknowledgementsSource;
  /** Over the cards, scrolling with them, such as the app's large title. */
  header?: ReactNode;
  labels: AcknowledgementsLabels;
  /** The row that opens every licence, such as "All licences (512)". */
  allLabel: (count: number) => string;
  /** Under the row that opens every licence. */
  allNote?: string;
  /** At the end of each row, in place of HeroUI's chevron, such as an `IconSymbol` of the app's. */
  chevron?: ReactNode;
  /** A featured row's tap, with the `entry` param `LicenceContent` reads back. */
  onOpenLicence: (entry: string) => void;
  /** The tap on the row that opens every licence, such as to an `AcknowledgementsContent`. */
  onOpenAll: () => void;
};
/**
 * The few works the app is built on, then the row that opens every licence: the short list alone,
 * which is its own scroll view, for a frame of the app's own.
 */
export declare function FeaturedAcknowledgementsContent({ acknowledgements, header, labels, allLabel, allNote, onOpenLicence, onOpenAll, classNames, chevron, contentContainerClassName, ...scroll }: FeaturedAcknowledgementsContentProps): ReactNode;
/** The featured screen's parts that take classes, merged over ui's own with HeroUI's `cn`. */
type FeaturedAcknowledgementsClassNames = FeaturedAcknowledgementsContentClassNames & {
  /** The large title. */
  title?: string | undefined;
};
/** The full list screen's parts that take classes: the content's, and the large title. */
type AcknowledgementsClassNames = AcknowledgementsContentClassNames & {
  /** The large title. */
  title?: string | undefined;
};
type AcknowledgementsScreenProps = AcknowledgementsSheetProps & Pick<AcknowledgementsContentProps, "acknowledgements" | "note" | "labels" | "chevron" | "onOpenLicence"> & {
  classNames?: AcknowledgementsClassNames;
  /** The large title, such as "Acknowledgements" or "All licences". */
  title: string;
};
/** Every work that ships inside the app, each row opening its licence. */
export declare function AcknowledgementsScreen({ acknowledgements, title, note, labels, classNames, chevron, onOpenLicence, ...sheet }: AcknowledgementsScreenProps): ReactNode;
type FeaturedAcknowledgementsScreenProps = AcknowledgementsSheetProps & Pick<FeaturedAcknowledgementsContentProps, "acknowledgements" | "labels" | "allLabel" | "allNote" | "chevron" | "onOpenLicence" | "onOpenAll"> & {
  classNames?: FeaturedAcknowledgementsClassNames;
  /** The large title, such as "Acknowledgements". */
  title: string;
};
/** The few works the app is built on, then the row that opens every licence. */
export declare function FeaturedAcknowledgementsScreen({ acknowledgements, title, labels, allLabel, allNote, chevron, onOpenLicence, onOpenAll, classNames, ...sheet }: FeaturedAcknowledgementsScreenProps): ReactNode;
/** The licence content's parts that take classes, merged over ui's own with HeroUI's `cn`. */
type LicenceContentClassNames = {
  /** The lines over the licence text: the work's credit and its versions. */
  credit?: string | undefined;
  /** The card the licence text sits in. */
  licenceCard?: string | undefined;
  /** Each paragraph of the licence text. */
  licenceText?: string | undefined;
};
type LicenceContentProps = AcknowledgementsScrollProps & {
  classNames?: LicenceContentClassNames;
  /** The app's list, from `createAcknowledgements`. */
  acknowledgements: AcknowledgementsSource;
  /** The route's `entry` param, as `onOpenLicence` handed it over; parsed here. */
  entry: string | string[] | undefined;
  /** Over the credit, scrolling with it, given the work's name, such as the app's large title. */
  renderHeader?: (name: string) => ReactNode;
  labels: AcknowledgementsLabels;
  /**
   * Over the text of a work that ships no copy of its licence, such as "suncalc names the MIT licence
   * but ships no copy of it, so this is the licence's standard text."
   */
  standardNote: (name: string, licence: string) => string;
  /**
   * In place of the content once the list holds no work at `entry`, such as expo-router's
   * `Redirect` to the list; an empty scroll view without it.
   */
  notFound?: ReactNode;
};
/**
 * One work's credit and full licence text, which is its own scroll view, for a frame of the app's
 * own. Each paragraph is its own selectable text, so a long press offers iOS's Copy for it.
 */
export declare function LicenceContent({ acknowledgements, entry, renderHeader, labels, standardNote, notFound, classNames, contentContainerClassName, ...scroll }: LicenceContentProps): ReactNode;
/** The licence screen's parts that take classes: the content's, and the large title. */
type LicenceClassNames = LicenceContentClassNames & {
  /** The large title. */
  title?: string | undefined;
};
type LicenceScreenProps = AcknowledgementsSheetProps & Pick<LicenceContentProps, "acknowledgements" | "entry" | "labels" | "standardNote"> & {
  classNames?: LicenceClassNames;
  /**
   * In place of the screen once the list holds no work at `entry`, such as expo-router's
   * `Redirect` to the list; an empty sheet without it.
   */
  notFound?: ReactNode;
};
/**
 * One work's full licence text. Each paragraph is its own selectable text, so a long press offers
 * iOS's Copy for that paragraph.
 */
export declare function LicenceScreen({ acknowledgements, entry, labels, standardNote, notFound, classNames, ...sheet }: LicenceScreenProps): ReactNode;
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
/** As `showDestructiveConfirm`, with a plain button that acts, such as Try Again. */
export declare function showConfirm({ title, message, dismissText, onDismiss, confirmText, onConfirm }: ConfirmContent, labels: AlertLabels): void;
type Alerts = {
  showNotice: (content: NoticeContent) => void;
  showDestructiveConfirm: (content: ConfirmContent) => void;
  showConfirm: (content: ConfirmContent) => void;
};
/** The three alerts with the labels `UiProvider` holds; it throws outside the provider. */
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
 * The glass disc alone, behind chrome that must own its outer node, such as the `Host` of a native
 * menu. Where glass cannot render, it draws the surface behind a hairline.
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
  /** Functions only: HeroUI's props also admit a Reanimated `SharedValue`, which nothing can call. */
  onPress?: (event: GestureResponderEvent) => void;
  onPressIn?: (event: GestureResponderEvent) => void;
  onPressOut?: (event: GestureResponderEvent) => void;
};
/**
 * HeroUI's `Button` with the provider's light haptic and `pressFeedback` on each press. A disabled
 * button takes no press, so it plays none. `IconButton` plays its own.
 */
export declare const Button: ((props: ButtonProps) => ReactNode) & {
  Label: typeof Button$1.Label;
};
type CrashScreenProps = {
  title: string;
  message: string;
  /** A button that tries again, such as an error boundary's `retry`; none where a retry fails the same way. */
  retry?: {
    label: string;
    onPress: () => void;
  };
};
/**
 * A screen in place of the app, such as a root error boundary's or a failed migration's. It reads
 * no provider, since none may stand above it: native views, colours from the theme's tokens. It
 * stays clear of the safe area and scrolls at accessibility text sizes.
 */
export declare function CrashScreen({ title, message, retry }: CrashScreenProps): ReactNode;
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
/** The calls the Package makes on the app's expo-application module, which the app passes in whole. */
type ApplicationModule = {
  nativeApplicationVersion: string | null;
  nativeBuildVersion: string | null;
};
/** The installed app's version and build, as "Version 1.4 (37)" prints them. */
type AppVersion = {
  version: string;
  build: string;
};
/** The version and build of the installed app; `1.0` and `1` where the platform has none, as on web. */
export declare function appVersion(application: ApplicationModule): AppVersion;
/** The App Store's page that opens on writing a review of the app with this id. */
export declare function reviewUrl(appStoreId: string): string;
/** The App Store's page of the app with this id, the link a share carries. */
export declare function storeUrl(appStoreId: string): string;
type SupportMail = {
  address: string;
  subject: string;
  /** The app's body, given the version and the build as `1.4 (37)`. */
  body: (version: string) => string;
  /** From `appVersion`. */
  version: AppVersion;
};
/** A `mailto:` to support whose body names the version and the build that wrote. */
export declare function supportMailUrl({ address, subject, body, version }: SupportMail): string;
type OpenMailOptions = {
  /**
   * Told when no mail account answers, which is no fault of the app, such as to show the address
   * in an alert, so the tap is never silent.
   */
  onUnavailable: () => void;
  /** Told of a throw from `onUnavailable`; without it the throw is rethrown on a later task. */
  onError?: UiErrorHandler;
};
/** Opens a `mailto:` URL, such as `supportMailUrl`'s; it resolves once iOS has answered. */
export declare function openMail(url: string, { onUnavailable, onError }: OpenMailOptions): Promise<void>;
/**
 * Opens a page outside the app, such as `reviewUrl`'s or the app's privacy policy. A page iOS cannot
 * open is the platform's answer, which nobody awaits: it goes to `onError`, and is dropped without
 * one, since a rethrow would end the app in a release build (ADR 0007).
 */
export declare function openOutside(url: string, onError?: UiErrorHandler): void;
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
/** What expo-router hands `redirectSystemPath`; `path` is often a whole URL. */
type SystemPathEvent = {
  path: string;
  initial: boolean;
};
type RedirectSystemPathConfig = {
  /** The app's read of its first-run flag. Called for each link, never subscribed. */
  isComplete: () => boolean;
  /**
   * The route that renders `FirstRunGate`; a cold link before the first run goes here, and one the
   * router cannot read.
   */
  gateHref?: string;
};
/**
 * The guard for `+native-intent.tsx`, which every URL from outside the app passes. Before the first
 * run, and for a link the router would throw on, a cold link goes to the gate and a warm one is
 * dropped, since the gate would stack the first run over the screen on show.
 */
export declare function createRedirectSystemPath({ isComplete, gateHref }: RedirectSystemPathConfig): (event: SystemPathEvent) => string | null;
/** Whether Dynamic Type is at one of the AX sizes; each screen decides what it lays out there. */
export declare function useIsAx(): boolean;
/** The slice of React Native's `LayoutChangeEvent` that `onTextLayout` reads, so an `onLayout` takes it. */
type TextLayoutEvent = {
  nativeEvent: {
    layout: {
      height: number;
    };
  };
};
type Stacked = {
  /** Whether the group takes its stacked layout. */
  isStacked: boolean;
  /** The group calls it from a layout effect, before the paint, when a value does not fit on one line. */
  onWrap: () => void;
  /**
   * For a text whose height follows the text size and not the group's layout. It tells when the
   * native layout has a new text size; `fontScale` comes sooner.
   */
  onTextLayout: (event: TextLayoutEvent) => void;
};
/**
 * Whether a group of values takes its stacked layout: at the AX sizes, and when one of them does not
 * fit on one line in the tight layout.
 */
export declare function useStacked(values: readonly string[], isAx: boolean): Stacked;
type EntranceMotionProps = {
  /** The view that enters. */
  children: ReactNode;
  /** The wrapper's own classes, such as `flex-1`, so the view keeps its place in the layout. */
  className?: string;
  testID?: string;
};
/**
 * Fades its view in and lifts it into place as it mounts; under Reduce Motion it only fades. A new
 * `key` plays it again. It starts at opacity 0, which keeps Liquid Glass from rendering: wrap no
 * glass control in it.
 */
export declare function EntranceMotion({ children, className, testID }: EntranceMotionProps): ReactElement;
type SuccessMotionProps = {
  /** The view that marks the success, such as a checkmark. */
  children: ReactNode;
  /** The wrapper's own classes, such as `self-center`, so the view keeps its place in the layout. */
  className?: string;
  testID?: string;
};
/**
 * Pops its view in with a bounce as it mounts; under Reduce Motion it only fades. A new `key` plays
 * it again. It starts at opacity 0, which keeps Liquid Glass from rendering: wrap no glass control
 * in it. It plays no haptic: `haptics` of the app does.
 */
export declare function SuccessMotion({ children, className, testID }: SuccessMotionProps): ReactElement;
/**
 * A spring as Board `id/Motion` names it. Both fields default to the 0.4 s spring that ends a
 * gesture with no bounce; a flick with momentum bounces slightly at `{ damping: 0.8 }`.
 */
type Spring = {
  /** The period of the undamped swing in seconds; 0.4 when left out. */
  readonly response?: number;
  /** The damping ratio, `1` for no bounce; 1 when left out. */
  readonly damping?: number;
};
/** A spring as Reanimated's physics takes it, with a mass of 1. */
export declare function springConfig(spring?: Spring): {
  mass: number;
  stiffness: number;
  damping: number;
};
/** Where a spring stands and how fast it moves, in units and units per second. */
type SpringState = {
  readonly position: number;
  readonly velocity: number;
};
/** The spring `seconds` later, pulling towards `target`, integrated in small semi-implicit steps. */
export declare function springStep(state: SpringState, { target, seconds, spring }: {
  target: number;
  seconds: number;
  spring?: Spring;
}): SpringState;
/** Whether a spring has come to rest at `target`, within `distance` and `speed` per second. */
export declare function isAtRest(state: SpringState, target: number, { distance, speed }: {
  distance: number;
  speed: number;
}): boolean;
type WorkingMotionProps = {
  /** The view that breathes, such as the drawing of work in progress. */
  children: ReactNode;
  /** The wrapper's own classes, such as `flex-1`, so the view keeps its place in the layout. */
  className?: string;
  testID?: string;
};
/**
 * Swells its view a little and lets it back, over and over, while it is mounted: mount it for as long
 * as the work goes on. Under Reduce Motion the view stands still.
 */
export declare function WorkingMotion({ children, className, testID }: WorkingMotionProps): ReactElement;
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
/** The part of expo-router's screen options that draws a screen's background. */
type ScreenOptions = {
  contentStyle: {
    backgroundColor: string | undefined;
  };
};
/**
 * The `screenOptions` of the app's `Stack`, which draws the background of each screen: a
 * `ScreenLayout` has no root view to draw it on.
 */
export declare function useScreenOptions(): ScreenOptions;
/**
 * What a native bar stands on: `default` leaves its background to the system, `clear` shows the
 * screen's ground through it, `sheet` paints the bar and the screens under it in the overlay, and
 * `clear-sheet` paints only the screens in the overlay and shows it through the bar.
 */
type BarVariant = "default" | "clear" | "sheet" | "clear-sheet";
/** The part of a native header's options that colours its title, back button, tint and ground. */
type BarOptions = {
  headerBackButtonDisplayMode: "minimal";
  headerTintColor: string | undefined;
  headerTitleStyle: {
    color: string | undefined;
  };
  headerLargeTitleStyle: {
    color: string | undefined;
  };
  /** On `clear` and `clear-sheet`. */
  headerTransparent?: true;
  /** On every variant but `default`: they draw no hairline. */
  headerShadowVisible?: false;
  /** On `sheet`. */
  headerStyle?: {
    backgroundColor: string | undefined;
  };
  /** On `sheet` and `clear-sheet`. */
  contentStyle?: {
    backgroundColor: string | undefined;
  };
};
/** The part of a native header's options that colours its search field. */
type SearchBarOptions = {
  headerSearchBarOptions: {
    tintColor: string | undefined;
    textColor: string | undefined;
    hintTextColor: string | undefined;
  };
};
/** What a native bar draws behind its title: nothing, a blur, or the system's glass. */
type BarMaterial = {
  headerTransparent: boolean;
  headerBlurEffect: "systemChromeMaterial" | undefined;
};
/** What the app picks for a form sheet. */
type FormSheetConfig = {
  /** The system's own without one. */
  cornerRadius?: number;
  /**
   * The heights the sheet rests at, ascending, each a share of the tallest from 0 to 1; it opens at
   * the first. As tall as its content by default.
   */
  detents?: "fitToContents" | readonly [number, ...number[]];
  /** Whether the sheet shows the system's grabber: `true` by default. */
  hasGrabber?: boolean;
};
/** The options of a form sheet: its heights, its grabber and the theme's overlay. */
type FormSheetOptions = {
  presentation: "formSheet";
  sheetAllowedDetents: "fitToContents" | number[];
  sheetGrabberVisible: boolean;
  sheetCornerRadius: number | undefined;
  contentStyle: {
    backgroundColor: string | undefined;
  };
};
/** The title, back button and tint of a native header, in the theme's foreground, on its ground. */
export declare function useBarOptions({ variant }?: {
  variant?: BarVariant;
}): BarOptions;
/** The tint, text and hint colours of a header's search field, from the theme. */
export declare function useSearchBarOptions(): SearchBarOptions;
/**
 * The bar's material for a screen whose content scrolls under it (`isCovering`) or does not.
 * Under Liquid Glass the system draws the bar over the content and a blur would double it; below
 * iOS 26, or under Reduce Transparency, the covering bar takes a system blur.
 */
export declare function useBarMaterial(isCovering: boolean): BarMaterial;
/** `useBarMaterial` for a caller that already knows whether Liquid Glass renders. */
export declare function barMaterial(isCovering: boolean, isGlass: boolean): BarMaterial;
/**
 * The `options` of a form sheet screen. The corner radius stays the app's; the title and the
 * toolbar are its own options.
 */
export declare function useFormSheetOptions({ cornerRadius, detents, hasGrabber }?: FormSheetConfig): FormSheetOptions;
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
type EdgeFadeProps = {
  /** The edge of the parent the fade sits on: the background is full there and clear inwards. */
  edge: "top" | "bottom";
  /** How far the fade reaches into the parent, in points. */
  height: number;
  /** Classes merged after the fade's own. */
  className?: string;
};
/**
 * Content fades into the background at a scroll view's edge, so it is not cut off. It lies over
 * the parent's `edge` and takes no touch; the parent is positioned.
 */
export declare function EdgeFade({ edge, height, className }: EdgeFadeProps): ReactNode;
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
  /** The content is itself a scroll view, which spreads `useScreenScroll`. */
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
  /** On the scroll view, or on the content where the screen does not scroll. */
  className?: string;
  contentContainerClassName?: string;
  /** Merged over the footer's gutter, never its inset: `*-safe-*` classes do not merge. */
  footerClassName?: string;
  /** On the scroll view, or on the content where the screen does not scroll. */
  testID?: string;
};
/**
 * The content padding of a shape. The scaffold puts it on its own content; a child that is itself
 * the scroll view (`scrolls="child"`) takes it from `useScreenScroll`.
 */
export declare function screenContentClasses(padding: ScreenPadding, { flowHeader, footer, nativeHeader }?: {
  flowHeader?: boolean;
  footer?: boolean;
  nativeHeader?: boolean;
}): string;
/**
 * A screen's frame: its insets per shape, the keyboard, a footer that rides it, a flow or floating
 * header, a FAB and a background. It draws no root view, so the scroll view stands first in the
 * screen and a native large title collapses; the `Stack` draws the screen's background.
 */
export declare function ScreenLayout(props: ScreenLayoutProps): ReactNode;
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
  /** How the band ends; `UiProvider`'s `headerEdge` when absent. */
  headerEdge?: HeaderEdge;
} & (ScrollHeaderTitleProps | { [Key in keyof ScrollHeaderTitleProps]?: never; });
/**
 * The header of a floating `ScreenLayout`: a band that fades in as content scrolls under it, a blur
 * ended by a hairline or a soft edge, and a title that arrives with it over the row.
 */
export declare function ScrollHeader({ title, titleAccessibilityLabel, titleTestID, onTitlePress, onTitleArrivedChange, titleArrivalOffset, headerEdge, children }: ScrollHeaderProps): ReactNode;
/** What the component reads of a query result, such as TanStack Query's. */
type ScreenQuery<Data> = {
  /** `undefined` until a read succeeds. */
  data: Data | undefined;
  isError: boolean;
  refetch: () => void;
};
type QueryScreenStateProps<Data> = {
  query: ScreenQuery<Data>;
  isEmpty: (data: Data) => boolean;
  loading: ReactNode;
  empty: ReactNode;
  failed: (retry: () => void) => ReactNode;
  refreshFailedNotice: string;
  noticeClassName?: string;
  /** `content` hands the notice to `children`, for a list that fills the screen to place. */
  noticePlacement?: "ahead" | "content";
  /** `notice` is `null` unless a refresh failed and `noticePlacement` is `content`. */
  children: (data: Data, notice: ReactElement | null) => ReactNode;
};
export declare function QueryScreenState<Data>({ query, isEmpty, loading, empty, failed, refreshFailedNotice, noticeClassName, noticePlacement, children }: QueryScreenStateProps<Data>): ReactNode;
/** `className` paints the scroll view; `contentContainerClassName` lays the parts out. */
type ScreenStateProps = ScrollViewProps;
type ScreenStateDrawingProps = ViewProps;
type ScreenStateTitleProps = TextProps;
type ScreenStateDescriptionProps = TextProps;
type ScreenStateActionsProps = ViewProps;
/**
 * The look of a Screen State, such as empty or failed, from the app's own parts. It goes in a
 * screen's `ScreenLayout`, which takes the insets, or in a part of one, such as a list's
 * `ListEmptyComponent`, and it scrolls where its content is taller than its room.
 */
export declare const ScreenState: ((props: ScreenStateProps) => ReactNode) & {
  /** VoiceOver skips the drawing and everything in it. */
  Drawing: (props: ScreenStateDrawingProps) => ReactNode;
  /** VoiceOver reads the title as a heading. */
  Title: (props: ScreenStateTitleProps) => ReactNode;
  Description: (props: ScreenStateDescriptionProps) => ReactNode;
  /** The app's buttons, stacked and centred. */
  Actions: (props: ScreenStateActionsProps) => ReactNode;
};
/** The colours of a switch that is off, each a palette token, as `usePaletteColor` takes it. */
type SwitchOffColors = {
  track?: PaletteToken | undefined;
  thumb?: PaletteToken | undefined;
};
/** The colours of a switch that is on, each a palette token, as `usePaletteColor` takes it. */
type SwitchOnColors = {
  track?: PaletteToken | undefined;
  thumb?: PaletteToken | undefined;
};
/** A value goes with whether it wraps under the title, as it does at an accessibility text size. */
type RowValue = {
  /** At the end of the row; under the title when `isStacked`. */
  value: string;
  isStacked: boolean;
} | {
  value?: never;
  isStacked?: never;
};
/** How a row's title reads: `link` marks an action, such as "Restore purchase", in place of a place to go. */
type SettingsRowVariant = "default" | "link";
/** A row's parts that take classes, merged over ui's own with HeroUI's `cn`. */
type SettingsRowClassNames = {
  /** The row itself; an `active:` class holds while it is pressed. */
  row?: string | undefined;
  title?: string | undefined;
  subtitle?: string | undefined;
};
type SettingsRowProps = RowValue & {
  title: string;
  classNames?: SettingsRowClassNames;
  /** `link` draws the title in the theme's link colour; `default` by default. */
  variant?: SettingsRowVariant;
  /** Under the title, such as a reminder's "Morning and evening". */
  subtitle?: string;
  /** An SF Symbol at the head of the row, tinted `accent`. */
  icon?: string;
  /** `push` opens a screen of the app, `out` leaves it, `none` has neither; `none` by default. */
  suffix?: "push" | "out" | "none";
  /** A control at the end of the row, such as a switch, in place of the suffix. */
  control?: ReactNode;
  onPress?: () => void;
  /** Mutes the title, takes no press and reads as dimmed; a `control` is the app's to disable. */
  isDisabled?: boolean;
  /** The title, the subtitle and the value by default, so VoiceOver names no symbol the row draws. */
  accessibilityLabel?: string;
  /**
   * `button` by default, and `text` for a row with no `onPress`, `control` or `isDisabled`. A row
   * whose `control` is only drawn, such as a placeholder bar, passes `text`.
   */
  accessibilityRole?: "button" | "link" | "switch" | "text";
  accessibilityState?: {
    checked: boolean;
  };
  /** Spoken for a mark the eye reads, such as the ↗ of a row that leaves the app. */
  accessibilityHint?: string;
  /** On the pressable of the row: the automation id, such as `settings.reminders`. */
  testID?: string;
};
/** One row of a section: the title, what sits under it or beside it, and its mark at the end. */
export declare function SettingsRow({ title, classNames, variant, subtitle, value, isStacked, icon, suffix, control, onPress, isDisabled, accessibilityLabel, accessibilityRole, accessibilityState, accessibilityHint, testID }: SettingsRowProps): ReactNode;
/** A switch row's parts that take classes, merged with HeroUI's `cn` as a `SettingsRow`'s are. */
type SwitchRowClassNames = Pick<SettingsRowClassNames, "row" | "title"> & {
  /** The root of HeroUI's `Switch`, such as its size. */
  switch?: string | undefined;
  /** The thumb of HeroUI's `Switch`, such as its size. */
  thumb?: string | undefined;
};
type SwitchRowProps = {
  classNames?: SwitchRowClassNames;
  /** The track and the thumb of an off switch, by palette token; HeroUI's colours by default. */
  offColors?: SwitchOffColors;
  /** The track and the thumb of an on switch, by palette token; HeroUI's colours by default. */
  onColors?: SwitchOnColors;
  /** The row's title, which VoiceOver reads as the switch's name. */
  label: string;
  /** What VoiceOver adds after the name and the state, such as what the switch changes. */
  hint?: string;
  /** An SF Symbol at the head of the row, tinted `accent`. */
  icon?: string;
  value: boolean;
  /** Told the value the person asks for; the row shows it once `value` carries it. */
  onToggle: (next: boolean) => void;
  /** On the pressable of the row: the automation id, such as `settings.haptics`. */
  testID?: string;
};
/**
 * A row that is itself the switch: a tap anywhere on it toggles, and VoiceOver reads one switch.
 * It plays the selection haptic after `onToggle`, so a haptics switch turned on is felt.
 */
export declare function SwitchRow({ label, classNames, offColors, onColors, hint, icon, value, onToggle, testID }: SwitchRowProps): ReactNode;
/** A section's parts that take classes, merged over ui's own with HeroUI's `cn`. */
type SettingsSectionClassNames = {
  card?: string | undefined;
  /** The hairline between two rows. */
  separator?: string | undefined;
};
type SettingsSectionProps = {
  classNames?: SettingsSectionClassNames;
  /** Over the card, in capitals. */
  title?: string;
  /** Under the card: what the section's rows do not say. */
  note?: string;
  /** The rows; a `null` row drops out with its separator. */
  children: ReactNode;
};
/** One card of rows, with an optional title over it and an optional note under it. */
export declare function SettingsSection({ title, note, classNames, children }: SettingsSectionProps): ReactNode;
type AppFooterProps = {
  /** The app's module, `import * as Application from "expo-application"`. */
  application: ApplicationModule;
  /** The first line, given the version and the build, such as "Cardpost 1.4 (37)". */
  versionLabel: (version: AppVersion) => string;
  /** The second line, the maker, such as "Made by byArcadia". */
  maker: string;
};
/** The lines Settings and About end with: the name with its version and build, and the maker. */
export declare function AppFooter({ application, versionLabel, maker }: AppFooterProps): ReactNode;
/** The app's words for `HelpSection`: the Package ships no language. */
type HelpSectionLabels = {
  rate: string;
  share: string;
  /** The text a share carries beside the App Store link. */
  shareMessage: string;
  contact: string;
  /** VoiceOver's hint on a row that leaves the app, such as "Opens outside the app". */
  opensOutside: string;
  mailSubject: string;
  /** The mail's body, given the version and the build as `1.4 (37)`. */
  mailBody: (version: string) => string;
  /** The notice's title when no mail account answers; its message is the address. */
  noMail: string;
  /** The notice's button, such as "OK"; `UiProvider`'s `done` label when absent. */
  noMailDismiss?: string;
};
/** The card's parts that take classes, merged as a `SettingsSection`'s and a `SettingsRow`'s are. */
type HelpSectionClassNames = Pick<SettingsRowClassNames, "row" | "title"> & SettingsSectionClassNames;
type HelpSectionProps = {
  /** The address Contact support writes to. */
  supportAddress: string;
  /** The app's App Store id: Rate and Share are not shown without it. */
  appStoreId?: string | undefined;
  /** The app's module, `import * as Application from "expo-application"`, for the mail's version. */
  application: ApplicationModule;
  labels: HelpSectionLabels;
  /** `row` and `title` reach all three rows; `card` and `separator`, the card. */
  classNames?: HelpSectionClassNames;
  /** The automation id of each row, on its pressable, such as `settings.contact`. */
  testIDs?: {
    rate?: string;
    share?: string;
    contact?: string;
  };
};
/** Rate, Share and Contact support: the card of Settings that speaks to the app's maker. */
export declare function HelpSection({ supportAddress, appStoreId, application, labels, classNames, testIDs }: HelpSectionProps): ReactNode;
/** The app's words for `LanguageRow`: the Package ships no language. */
type LanguageRowLabels = {
  /** VoiceOver's hint on a row that leaves the app, such as "Opens outside the app". */
  opensOutside: string;
};
type LanguageRowProps = {
  /** The row's words, such as "App language". */
  title: string;
  /** The language the app shows, such as "Polski". */
  value: string;
  /** Whether the value wraps under the title, as it does at an accessibility text size. */
  isStacked: boolean;
  labels: LanguageRowLabels;
  /** `SettingsRow`'s, such as the size the app's other settings rows have. */
  classNames?: SettingsRowClassNames;
  /** On the pressable of the row: the automation id, such as `settings.language`. */
  testID?: string;
};
/**
 * The "App language" row, which opens the app's page in iPhone Settings. A page iOS cannot open goes
 * to `UiProvider`'s `onError` and is dropped without one, since a rethrow would end the app (ADR 0007).
 */
export declare function LanguageRow({ title, value, isStacked, labels, classNames, testID }: LanguageRowProps): ReactNode;
type UsageSwitchProps = {
  /** The row's words, such as "Share anonymous usage". */
  label: string;
  /** What VoiceOver adds after the name and the state. */
  hint?: string;
  /** The track and the thumb of the off switch, as `SwitchRow` takes them. */
  offColors?: SwitchOffColors;
  /** The track and the thumb of the on switch, as `SwitchRow` takes them. */
  onColors?: SwitchOnColors;
  /** The stored value, such as the app's `analyticsEnabled` entry. */
  value: boolean;
  /** The app's call that turns analytics on, which writes `value` before its first await. */
  onTurnOn: () => Promise<void>;
  /** The app's call that turns analytics off, which writes `value` before its first await. */
  onTurnOff: () => Promise<void>;
  /** On the pressable of the row: the automation id, such as `settings.usage`. */
  testID?: string;
};
/**
 * The "Share anonymous usage" switch, a bare row the app puts in its own `SettingsSection`. It moves
 * only through `value`, which the app's calls write; a rejection goes to `UiProvider`'s `onError`.
 */
export declare function UsageSwitch({ label, hint, offColors, onColors, value, onTurnOn, onTurnOff, testID }: UsageSwitchProps): ReactNode;
/** What stands at the end: the × and what goes with it, or `end` where the band draws no ×. */
type SheetBandTrailing = {
  canClose?: true;
  /** VoiceOver's label of the ×. */
  closeLabel: string;
  onClose: () => void;
  end?: never;
} | {
  canClose: false;
  closeLabel?: never;
  onClose?: never;
  /** What sits at the end in place of the ×: an action, such as "+" on a list. */
  end?: ReactNode;
};
type SheetBandProps = SheetBandTrailing & {
  /** The sheet's title, which arrives small in the band once the large title scrolls under it. */
  title?: string;
  /** The scroll at which the title starts to arrive: the large title's bottom edge. */
  titleArrivalOffset?: number;
  /** Takes the band's row, whose height pads the content under it. */
  onBandLayout?: (event: LayoutChangeEvent) => void;
  /** Told when the band's title takes over from the large title and when it gives it back. */
  onTitleArrivedChange?: (hasArrived: boolean) => void;
  /** What sits at the start: a back button, or an action such as "Edit". */
  start?: ReactNode;
  /** How the band ends; `UiProvider`'s `headerEdge` when absent. */
  headerEdge?: HeaderEdge;
};
/** The props a sheet's large title spreads, so VoiceOver skips it while the band holds the title. */
type LargeTitleProps = {
  onLayout?: (event: LayoutChangeEvent) => void;
  accessibilityElementsHidden?: boolean;
  importantForAccessibility?: "auto" | "no-hide-descendants";
};
type SheetTitle = {
  /** Spread on `SheetBand`. */
  band: Required<Pick<SheetBandProps, "titleArrivalOffset" | "onTitleArrivedChange" | "onBandLayout">>;
  /** Spread on the large title. */
  largeTitle: LargeTitleProps;
  /** On a wrapper the large title sits in, so the wrapper's `y` joins the title's. */
  onParentLayout: (event: LayoutChangeEvent) => void;
};
/**
 * Ties a sheet's large title to its band: the title's bottom edge is where the band's title starts
 * to arrive, and VoiceOver skips the large title while the band's holds it.
 */
export declare function useSheetTitle(): SheetTitle;
/** What `useLargeTitle` returns: the large title's props, and its wrapper's `onParentLayout`. */
type LargeTitle = {
  largeTitle: LargeTitleProps;
  onParentLayout?: (event: LayoutChangeEvent) => void;
};
/**
 * The props a large title spreads, and its wrapper's `onParentLayout`, from the `SettingsSheet`
 * around it; outside one, no props.
 */
export declare function useLargeTitle(): LargeTitle;
/**
 * The header of a page sheet, for a `ScreenLayout` with `padding="sheet"` and
 * `headerMode="floating"`: `start` and the glass ×, or `end`, in a row at the sheet's top, over the
 * band that fades in as the content scrolls under it, with the sheet's title arriving in it.
 */
export declare function SheetBand({ title, titleArrivalOffset, onBandLayout, onTitleArrivedChange, start, headerEdge, ...trailing }: SheetBandProps): ReactNode;
type UiProviderProps = {
  /** The app's haptics, from `createHaptics`: every button plays behind the app's own switch. */
  haptics: Haptics;
  /**
   * Whether the Package's buttons play a haptic on each press; `true` when absent. `false` is for an
   * app that plays its own haptic where the screen changes.
   */
  hasPressHaptics?: boolean;
  /** The app's module: `import * as GlassEffect from "expo-glass-effect"`. */
  glassEffect: GlassEffectModule;
  /** The app's module: `import * as Symbols from "expo-symbols"`. */
  symbols: SymbolsModule;
  /** The app's module, `import * as Blur from "expo-blur"`, for `ScrollHeader`'s band alone. */
  blur?: BlurModule;
  /**
   * How every `ScrollHeader`, `SheetBand` and `SettingsSheet` ends its band: `hairline` when absent.
   * A header's own `headerEdge` wins over it.
   */
  headerEdge?: HeaderEdge;
  /** The app's expo-router `router`. */
  router: UiRouter;
  /**
   * The app's `HeaderShownContext` from `expo-router/react-navigation`: `ScreenLayout` reads from it
   * whether the screen sits under a native header.
   */
  headerShownContext: Context<boolean>;
  /** The app's words for the alert buttons, such as its translations of "Done". */
  labels: AlertLabels;
  /**
   * Told of a failure the Package catches, with a `UiOperation` or the app's tag of a write
   * `useGuardedWrite` guards; the shape of `error-reporting`'s `captureException`, so the app passes
   * it straight in.
   */
  onError?: UiErrorHandler;
  /** The press of the Package's HeroUI pressables; HeroUI's own when absent, native on glass. */
  pressFeedback?: PressFeedback;
  children?: ReactNode;
};
/** Hands the app's haptics, modules and router to every component of the Package. */
export declare function UiProvider({ haptics, hasPressHaptics, glassEffect, symbols, blur, headerEdge, router, headerShownContext, labels, onError, pressFeedback, children }: UiProviderProps): ReactElement;
/** What the app hands over of its router, to tell which screen is in front. */
type ScreenFocus = {
  /** Whether the screen that calls it is in front: expo-router's `useIsFocused`. */
  useIsFocused: () => boolean;
};
/**
 * The room a scroll view needs under its content, in points, while a toast stands at the bottom of
 * the screen in front; 0 otherwise. `ScreenLayout` and a fitted `SheetFrame` take it themselves: an
 * app's own scroll view passes it as `contentInset={{ bottom }}`.
 */
export declare function useToastRoom(): number;
type ToastConfig = Extract<HeroUINativeConfig["toast"], object>;
type UiProvidersProps = UiProviderProps & {
  /** Where HeroUI's toasts sit; HeroUI's `top` when absent. */
  toastPlacement?: "top" | "bottom";
  /**
   * HeroUI's toast insets: how far a toast stays from each edge of the screen, in points. An edge
   * given here replaces HeroUI's distance, the safe area inset included, and an edge left out keeps
   * it. `{ bottom: 90 }` stands a bottom toast above a native tab bar.
   */
  toastInsets?: ToastConfig["insets"];
  /**
   * The app's router, as `const focus = { useIsFocused }` over expo-router's hook. With it the screen
   * in front says where a bottom toast stands, and `toastInsets.bottom` holds only where none does.
   */
  focus?: ScreenFocus;
};
/**
 * The providers of the app's root, outermost first: the gesture root, `ReduceMotionBridge`,
 * keyboard-controller's, HeroUI's and `UiProvider`. Reduce Motion turns HeroUI's animations off, and
 * the Package's buttons dim on a press instead. The app adds no safe-area provider.
 */
export declare function UiProviders({ toastPlacement, toastInsets, focus, ...ui }: UiProvidersProps): ReactElement;
/** A view of the app's that keeps a touch from the pager while its page shows. */
type PagerClaim = {
  /** The page the view sits on, from 0. */
  readonly page: number;
  /** The view: a touch that starts inside its box on screen never turns the page. */
  readonly area: AnimatedRef<View>;
};
type SwipePagerProps = {
  /** The pages, one child each, in order. */
  children: ReactNode;
  /** The page shown, from 0. A new value from the app, such as a "Continue" press, settles there. */
  page: number;
  /** A swipe has landed on `page`. A throw goes to `UiProvider`'s `onError`. */
  onPageChange: (page: number) => void;
  /** The app's own views on the pages, such as a slider, whose touches the pager leaves alone. */
  claims?: readonly PagerClaim[];
  /** The pager's frame, on top of `flex-1 overflow-hidden`. */
  className?: string;
  /** On the frame and on its pan, which gesture-handler's `getByGestureTestId` finds in a test. */
  testID?: string;
};
/**
 * Pages side by side that follow the finger and settle with a spring, a slight bounce after a flick.
 * Under Reduce Motion a 40 pt swipe or a flick cross-fades to the next page, and nothing springs.
 */
export declare function SwipePager({ children, page, onPageChange, claims, className, testID }: SwipePagerProps): ReactNode;
/** Class names for the parts of `PagerDots`. */
type PagerDotsClassNames = {
  /** Every dot, on top of its size and shape. */
  readonly dot?: string;
  /** The dot of the shown page, on top of `dot`. */
  readonly activeDot?: string;
};
type PagerDotsProps = {
  /** The shown page, from 0. */
  page: number;
  /** How many pages the pager has. */
  total: number;
  /** The words VoiceOver reads for the dots, `page` from 0. The package ships no copy. */
  label: (page: number, total: number) => string;
  classNames?: PagerDotsClassNames;
  testID?: string;
};
/** One dot per page under a `SwipePager`, read by VoiceOver as one image. */
export declare function PagerDots({ page, total, label, classNames, testID }: PagerDotsProps): ReactElement;
/** How long a toast such as "Removed Kate · Undo" stays, in milliseconds: its `duration`. */
export declare const UNDO_MS = 6e3;
type UndoToastProps = ToastComponentProps & {
  /** What the person just did, such as "Removed Kate". */
  label: string;
  /** The action's words, such as "Undo". */
  actionLabel: string;
  /** Told once the action hides the toast; a throw goes to `UiProvider`'s `onError`. */
  onUndo: () => void;
};
/**
 * A HeroUI toast with one action, such as "Removed Kate · Undo": the action hides the toast, then
 * calls `onUndo`. At the accessibility text sizes the action drops under the label, as a side by
 * side one would squeeze the label to a letter a line.
 */
export declare function UndoToast({ label, actionLabel, onUndo, ...toast }: UndoToastProps): ReactNode;
type ToastAnchor = {
  /** For the view toasts stand above. */
  ref: (view: ViewInstance | null) => void;
  /** For the same view, which moves or grows. */
  onLayout: () => void;
};
/**
 * Keeps toasts above a view pinned outside a footer, such as a button at the bottom of the content:
 * spread it on that view. It counts while the view is mounted and its screen is in front.
 */
export declare function useToastAnchor(): ToastAnchor;
/**
 * One write in flight per hook instance, not per screen, and one door for what a failed one reports
 * and shows. The guard is a ref, not state: only a ref closes the frame in which two taps both see
 * the render before `isDisabled` lands. A throw from `onError` is rethrown later; the notice shows.
 */
export declare function useGuardedWrite<Operation extends string = never>(operation: NoInfer<Operation>, notice: Required<Pick<NoticeContent, "title" | "message">>): (write: () => Promise<void>) => Promise<void>;
/** The points a field inside `ScreenLayout`'s `keyboardBlock` gives up while the keyboard is up. */
export declare function useKeyboardSqueeze(): SharedValue<number>;
/** Whether Liquid Glass renders now, so the app's own chrome chooses its path as `IconButton` does. */
export declare function useLiquidGlass(): boolean;
type SheetFrameBase = {
  children: ReactNode;
  /** On the view that holds the content and the footer. */
  testID?: string;
};
/** Fills the sheet, whose height the app picks; the child is the scroll view, or holds it. */
type FillingSheet = {
  fits?: "sheet";
  barHeight?: never;
  footer?: never;
  contentContainerClassName?: never;
  footerClassName?: never;
};
/** As tall as its content, for a sheet that fits it; past the tallest sheet the content scrolls. */
type FittedSheet = {
  fits: "content";
  /** The height of a transparent native bar, which the content starts under; 0 by default. */
  barHeight?: number;
  /** Below the content and always in view: a CTA. */
  footer?: ReactNode;
  /** Merged over the content's gutter and gap. */
  contentContainerClassName?: string;
  /** Merged over the footer's gutter. */
  footerClassName?: string;
};
type SheetFrameProps = SheetFrameBase & (FillingSheet | FittedSheet);
/**
 * The frame of a native sheet: its content stands clear of the side insets, and a fitted sheet's
 * footer clear of the home indicator and the keyboard. The sheet's ground is the `Stack`'s.
 */
export declare function SheetFrame(props: SheetFrameProps): ReactNode;
export type { Acknowledgement, Acknowledgements, AcknowledgementsClassNames, AcknowledgementsConfig, AcknowledgementsContentClassNames, AcknowledgementsContentProps, AcknowledgementsLabels, AcknowledgementsScreenProps, AcknowledgementsScrollProps, AcknowledgementsSheetProps, AcknowledgementsSource, AcknowledgementsState, AlertLabels, Alerts, AppFooterProps, AppVersion, ApplicationModule, BackHeaderProps, BarMaterial, BarOptions, BarVariant, BlurModule, BlurViewProps, ButtonProps, CapsuleButtonProps, CapsuleButtonVariant, ColorScheme, ColorSchemeControls, ColorSchemeStorage, ConfirmContent, CrashScreenProps, EdgeFadeProps, EntranceMotionProps, FeaturedAcknowledgementsClassNames, FeaturedAcknowledgementsContentClassNames, FeaturedAcknowledgementsContentProps, FeaturedAcknowledgementsScreenProps, FeaturedWork, FirstRunGateProps, FormSheetConfig, FormSheetOptions, GlassChromeDiscProps, GlassEffectModule, GlassViewProps, Haptics, HapticsConfig, HapticsModule, HapticsOperation, HeaderEdge, HelpSectionClassNames, HelpSectionLabels, HelpSectionProps, IconButtonProps, IconButtonSize, IconButtonVariant, IconSymbolProps, LanguageRowLabels, LanguageRowProps, LargeTitle, LargeTitleProps, LicenceClassNames, LicenceContentClassNames, LicenceContentProps, LicenceScreenProps, NoticeContent, OpenMailOptions, PagerClaim, PagerDotsClassNames, PagerDotsProps, PaletteToken, PressFeedback, QueryScreenStateProps, RedirectSystemPathConfig, ScreenFocus, ScreenLayoutProps, ScreenOptions, ScreenPadding, ScreenQuery, ScreenScroll, ScreenScrollRef, ScreenStateActionsProps, ScreenStateDescriptionProps, ScreenStateDrawingProps, ScreenStateProps, ScreenStateTitleProps, ScrollHeaderProps, SearchBarOptions, SettingsRowClassNames, SettingsRowProps, SettingsRowVariant, SettingsSectionClassNames, SettingsSectionProps, SettingsSheetClassNames, SettingsSheetGap, SettingsSheetProps, SettingsTitleProps, SheetBandProps, SheetFrameProps, SheetTitle, Spring, SpringState, Stacked, SuccessMotionProps, SupportMail, SwipePagerProps, SwitchOffColors, SwitchOnColors, SwitchRowClassNames, SwitchRowProps, SymbolViewProps, SymbolWeight, SymbolsModule, SystemPathEvent, TextLayoutEvent, ToastAnchor, UiErrorHandler, UiHref, UiOperation, UiProviderProps, UiProvidersProps, UiRouter, UndoToastProps, UsageSwitchProps, WorkingMotionProps };