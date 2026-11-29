import { createContext, useContext, useMemo, useState } from "react";
import type { ReactElement, ReactNode } from "react";
import { withUniwind } from "uniwind";

import type { Haptics } from "./haptics/create-haptics.ts";
import type {
  AlertLabels,
  BlurModule,
  GlassEffectModule,
  GlassViewProps,
  SymbolsModule,
  UiErrorHandler,
  UiRouter,
} from "./ui-modules.ts";

export type UiProviderProps = {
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
  children?: ReactNode;
};

/** The app's `GlassView` with a `className` that Uniwind maps onto `style` alone. */
export type StyledGlassView = (props: GlassViewProps & { className?: string }) => ReactNode;

type ResolvedGlass = {
  /** Both of expo-glass-effect's gates, read once: neither changes while the app runs. */
  isReady: boolean;
  View: StyledGlassView;
};

type UiContextValue = {
  haptics: Haptics;
  router: UiRouter;
  labels: AlertLabels;
  onError: UiErrorHandler | undefined;
  glass: ResolvedGlass;
  SymbolView: SymbolsModule["SymbolView"];
  BlurView: BlurModule["BlurView"] | undefined;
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
  glassEffect,
  symbols,
  blur,
  router,
  labels,
  onError,
  children,
}: UiProviderProps): ReactElement {
  const [glass] = useState(() => resolveGlass(glassEffect));

  const value = useMemo(
    () => ({
      haptics,
      router,
      labels,
      onError,
      glass,
      SymbolView: symbols.SymbolView,
      BlurView: blur?.BlurView,
    }),
    [haptics, router, labels, onError, glass, symbols.SymbolView, blur?.BlurView],
  );

  return <UiContext value={value}>{children}</UiContext>;
}

/**
 * The app's `onError` from `UiProvider`, or `undefined` when the app passed none or the caller sits
 * outside the provider, as the accessibility hooks do in a root layout.
 */
export function useUiErrorHandler(): UiErrorHandler | undefined {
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
