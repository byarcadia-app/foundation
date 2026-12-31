import { createContext, useContext, useMemo, useState } from "react";
import type { Context, ReactElement, ReactNode } from "react";
import { withUniwind } from "uniwind";

import { toScaleAnimation } from "#src/buttons/press-feedback.ts";
import type { PressFeedback, HeroScale } from "#src/buttons/press-feedback.ts";
import type { Haptics } from "#src/haptics/create-haptics.ts";
import type { HeaderEdge } from "#src/screen/soft-edge.tsx";

import type {
  AlertLabels,
  BlurModule,
  GlassEffectModule,
  GlassViewProps,
  ReportError,
  SymbolsModule,
  UiErrorHandler,
  UiRouter,
} from "./ui-modules.ts";

export type UiProviderProps = {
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

/** The app's `GlassView` with a `className` that Uniwind maps onto `style` alone. */
export type StyledGlassView = (props: GlassViewProps & { className?: string }) => ReactNode;

type ResolvedGlass = {
  /** Both of expo-glass-effect's gates, read once: neither changes while the app runs. */
  isReady: boolean;
  View: StyledGlassView;
};

/** The haptics a press may play. */
type PressHaptics = Pick<Haptics, "light" | "medium">;

const SILENT_PRESS: PressHaptics = { light: () => {}, medium: () => {} };

type UiContextValue = {
  haptics: Haptics;
  /** The app's haptics for a button's press, silent when the app turned them off. */
  pressHaptics: PressHaptics;
  router: UiRouter;
  headerShownContext: Context<boolean>;
  labels: AlertLabels;
  onError: ReportError | undefined;
  glass: ResolvedGlass;
  SymbolView: SymbolsModule["SymbolView"];
  BlurView: BlurModule["BlurView"] | undefined;
  headerEdge: HeaderEdge;
  /** The app's `pressFeedback` as HeroUI's scale animation. */
  pressScale: HeroScale | undefined;
};

const UiContext = createContext<UiContextValue | null>(null);

function resolveGlass(glassEffect: GlassEffectModule): ResolvedGlass {
  return {
    // The API gate guards iOS 26 betas that ship without it and crash on render (expo/expo#40911).
    isReady: glassEffect.isGlassEffectAPIAvailable() && glassEffect.isLiquidGlassAvailable(),
    // Auto mode turns `glassEffectStyle` into a style array, and no glass is ever built.
    View: withUniwind(glassEffect.GlassView, { style: { fromClassName: "className" } }),
  };
}

/** Hands the app's haptics, modules and router to every component of the Package. */
export function UiProvider({
  haptics,
  hasPressHaptics = true,
  glassEffect,
  symbols,
  blur,
  headerEdge = "hairline",
  router,
  headerShownContext,
  labels,
  onError,
  pressFeedback,
  children,
}: UiProviderProps): ReactElement {
  const [glass] = useState(() => resolveGlass(glassEffect));
  // Keyed on the fields, so an app that writes the object inline renders no pressable anew.
  const { scale, duration, easing } = pressFeedback ?? {};
  const pressScale = useMemo(
    () =>
      scale === undefined || duration === undefined
        ? undefined
        : toScaleAnimation({ scale, duration, easing }),
    [scale, duration, easing],
  );

  const value = useMemo(
    () => ({
      haptics,
      pressHaptics: hasPressHaptics ? haptics : SILENT_PRESS,
      router,
      headerShownContext,
      labels,
      onError,
      glass,
      SymbolView: symbols.SymbolView,
      BlurView: blur?.BlurView,
      headerEdge,
      pressScale,
    }),
    [
      haptics,
      hasPressHaptics,
      router,
      headerShownContext,
      labels,
      onError,
      glass,
      symbols.SymbolView,
      blur?.BlurView,
      headerEdge,
      pressScale,
    ],
  );

  return <UiContext value={value}>{children}</UiContext>;
}

/**
 * The app's `onError` from `UiProvider`, or `undefined` when the app passed none or the caller sits
 * outside the provider, as the accessibility hooks do in a root layout.
 */
export function useUiErrorHandler(): ReportError | undefined {
  return useContext(UiContext)?.onError;
}

/** What `UiProvider` holds, for the component or hook named; it throws outside the provider. */
export function useUi(component: string): UiContextValue {
  const value = useContext(UiContext);
  if (value === null) {
    throw new Error(
      `${component} is used outside UiProvider. Render UiProvider once, inside HeroUINativeProvider in the root layout.`,
    );
  }
  return value;
}
