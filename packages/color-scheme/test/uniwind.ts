import { useSyncExternalStore } from "react";
import type { ThemeName, Uniwind as RealUniwind, useUniwind as realUseUniwind } from "uniwind";

import type { ColorScheme } from "#src/index.ts";

export type SystemScheme = "light" | "dark";

let systemScheme: SystemScheme = "light";
// React Native's own state: the scheme the app forces, and the scheme it last reported to JS.
let override: SystemScheme | null = null;
let reportedScheme: SystemScheme = systemScheme;
let currentTheme: ThemeName = systemScheme;
let hasAdaptiveThemes = true;
const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const paint = (theme: ThemeName, isAdaptive: boolean) => {
  if (theme === currentTheme && isAdaptive === hasAdaptiveThemes) {
    return;
  }
  currentTheme = theme;
  hasAdaptiveThemes = isAdaptive;
  for (const listener of listeners) {
    listener();
  }
};

// React Native's `appearanceChanged`, which Uniwind follows only while no theme is chosen.
const reportAppearance = (scheme: SystemScheme) => {
  reportedScheme = scheme;
  if (hasAdaptiveThemes) {
    paint(scheme, true);
  }
};

/** `Uniwind.setTheme` as Uniwind 1.13 runs it on a device, for the schemes the Package passes. */
export const Uniwind = {
  setTheme(theme: ColorScheme): void {
    if (theme === "system") {
      // Uniwind reads React Native's last report before it clears the override that report holds.
      paint(reportedScheme, true);
      override = null;
      return;
    }
    override = theme;
    reportedScheme = theme;
    paint(theme, false);
  },
} satisfies Pick<typeof RealUniwind, "setTheme">;

export const useUniwind: typeof realUseUniwind = () => ({
  theme: useSyncExternalStore(subscribe, () => currentTheme),
  hasAdaptiveThemes: useSyncExternalStore(subscribe, () => hasAdaptiveThemes),
});

/** Uniwind as the app launches: no theme set yet, so it follows the system, which shows `scheme`. */
export function launchUniwind(scheme: SystemScheme): void {
  systemScheme = scheme;
  override = null;
  reportedScheme = scheme;
  currentTheme = scheme;
  hasAdaptiveThemes = true;
  listeners.clear();
}

/** The person switches the system appearance; React Native reports it unless the app forces one. */
export function setSystemScheme(scheme: SystemScheme): void {
  systemScheme = scheme;
  if (override === null) {
    reportAppearance(scheme);
  }
}

/** React Native's report once a cleared override lets the system's scheme show again. */
export function reportSystemScheme(): void {
  if (override === null) {
    reportAppearance(systemScheme);
  }
}
