import type { ReactNode } from "react";
import type { ColorValue, ViewProps } from "react-native";

/**
 * A component type whose props are checked both ways, so an app's module fits where the SDK types a
 * prop narrower than the Package passes it, as expo-symbols types `name` as its SF Symbol union.
 */
type BivariantComponent<Props> = { bivarianceHack(props: Props): ReactNode }["bivarianceHack"];

/** The Liquid Glass styles the Package renders, from expo-glass-effect's `GlassStyle`. */
export type GlassEffectStyle = "regular" | "clear";

/** The props the Package passes to expo-glass-effect's `GlassView`. */
export type GlassViewProps = ViewProps & {
  glassEffectStyle?: GlassEffectStyle;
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
 * The props of expo-symbols' `SymbolView` that the Package passes, as wide as the SDK takes each, so
 * the SDK's own props fit them. The Package passes a name and one weight.
 */
export type SymbolViewProps = {
  /** An SF Symbol name, such as `chevron.left`. */
  name: string | { ios?: string; android?: string; web?: string };
  size?: number;
  weight?: SymbolWeight | { ios: SymbolWeight; android: string };
  tintColor?: ColorValue;
};

/** The calls the Package makes on the app's expo-symbols module, which the app passes in whole. */
export type SymbolsModule = {
  SymbolView: BivariantComponent<SymbolViewProps>;
};

/** A route param's value, from expo-router's `UnknownInputParams`. */
type HrefParam = string | number | undefined | null | (string | number)[];

/** A route, as expo-router's `Href` takes one: a path, or a pathname with its params. */
export type UiHref = string | { pathname: string; params?: { [param: string]: HrefParam } };

/** The calls the Package makes on the app's expo-router `router`. */
export type UiRouter = {
  canGoBack: () => boolean;
  back: () => void;
  /** A method, checked both ways, so a router typed by the app's own routes fits. */
  replace(href: UiHref): void;
};

/** The copy a component shows, in the app's language. */
export type UiLabels = {
  /** The accessibility label of a back button. */
  goBack: string;
};
