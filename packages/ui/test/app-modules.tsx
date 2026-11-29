import { useEffect, useState } from "react";
import type { ReactElement } from "react";

import type {
  AlertLabels,
  BlurModule,
  BlurViewProps,
  GlassEffectModule,
  GlassViewProps,
  Haptics,
  SymbolsModule,
  SymbolViewProps,
  UiHref,
  UiRouter,
} from "#src/index.ts";

export type GlassGates = {
  /** `isGlassEffectAPIAvailable()`: false on an iOS 26 beta without the API. */
  isApiAvailable?: boolean;
  /** `isLiquidGlassAvailable()`: false below iOS 26. */
  isComponentAvailable?: boolean;
};

export type FakeGlassEffect = GlassEffectModule & {
  /** The props of every `GlassView` rendered, in order. */
  rendered: GlassViewProps[];
};

/** The app's expo-glass-effect on a device whose gates answer as given. */
export function createFakeGlassEffect({
  isApiAvailable = true,
  isComponentAvailable = true,
}: GlassGates = {}): FakeGlassEffect {
  const rendered: GlassViewProps[] = [];
  return {
    rendered,
    isGlassEffectAPIAvailable: () => isApiAvailable,
    isLiquidGlassAvailable: () => isComponentAvailable,
    GlassView: (props): ReactElement => {
      rendered.push(props);
      return <div data-testid="glass-view">{props.children}</div>;
    },
  };
}

export type FakeSymbols = SymbolsModule & {
  /** The props of every `SymbolView` rendered, in order. */
  rendered: SymbolViewProps[];
};

/** The app's expo-symbols. */
export function createFakeSymbols(): FakeSymbols {
  const rendered: SymbolViewProps[] = [];
  return {
    rendered,
    SymbolView: (props): ReactElement => {
      rendered.push(props);
      return <span data-symbol={props.name} />;
    },
  };
}

export type FakeBlur = BlurModule & {
  /** The props of every `BlurView` rendered, in order. */
  rendered: BlurViewProps[];
};

/** The app's expo-blur. */
export function createFakeBlur(): FakeBlur {
  const rendered: BlurViewProps[] = [];
  return {
    rendered,
    BlurView: (props): ReactElement => {
      rendered.push(props);
      return <div data-testid="blur-view" />;
    },
  };
}

export type FakeHaptics = Haptics & {
  /** Each haptic played, in order. */
  played: (keyof Haptics)[];
};

/** The app's `Haptics` from `createHaptics`, with its switch on. */
export function createFakeHaptics(): FakeHaptics {
  const played: (keyof Haptics)[] = [];
  const play = (feedback: keyof Haptics) => () => {
    played.push(feedback);
  };
  return {
    played,
    light: play("light"),
    medium: play("medium"),
    heavy: play("heavy"),
    success: play("success"),
    warning: play("warning"),
    error: play("error"),
    selection: play("selection"),
  };
}

export type FakeErrors = {
  /** Each failure the app was told about, in order. */
  reported: { cause: unknown; operation: string }[];
  onError: (cause: unknown, context: { operation: string }) => void;
};

/** The app's `onError`, such as `error-reporting`'s `captureException`. */
export function createFakeErrors(): FakeErrors {
  const reported: FakeErrors["reported"] = [];
  return {
    reported,
    onError: (cause, { operation }) => {
      reported.push({ cause, operation });
    },
  };
}

/** The app's translations of the three alert buttons. */
export const alertLabels: AlertLabels = { done: "Done", cancel: "Cancel", confirm: "Confirm" };

export type Navigation = { to: "back" } | { to: "replace"; href: UiHref };

export type FakeRouter = UiRouter & {
  /** Each navigation, in order. */
  navigations: Navigation[];
  /** What `canGoBack()` answers. */
  hasHistory: boolean;
  /** Stands for expo-router's root: render it after the app, and a queued `replace` lands in its effect. */
  Host: () => null;
};

/**
 * The app's expo-router `router`. As in expo-router 57, `replace` only queues; the root runs the
 * queue in a `useEffect`, so a navigation lands after the commit that asked for it.
 */
export function createFakeRouter(): FakeRouter {
  const queue: UiHref[] = [];
  let wake: (() => void) | undefined;

  const router: FakeRouter = {
    navigations: [],
    hasHistory: true,
    canGoBack: () => router.hasHistory,
    back: () => {
      router.navigations.push({ to: "back" });
    },
    replace: (href) => {
      queue.push(href);
      wake?.();
    },
    Host: () => {
      const [, setRuns] = useState(0);
      useEffect(() => {
        wake = () => {
          setRuns((runs) => runs + 1);
        };
        return () => {
          wake = undefined;
        };
      }, []);
      // No dependencies: the queue runs after each commit of the root, as expo-router's does.
      useEffect(() => {
        for (const href of queue.splice(0)) {
          router.navigations.push({ to: "replace", href });
        }
      });
      return null;
    },
  };
  return router;
}
