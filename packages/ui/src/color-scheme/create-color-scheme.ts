import { Uniwind, useUniwind } from "uniwind";
import type { ThemeName } from "uniwind";

/** The choices a picker offers, in its order. `system` is no choice: the scheme follows the system. */
export const COLOR_SCHEMES: readonly ["system", "light", "dark"] = ["system", "light", "dark"];

export type ColorScheme = (typeof COLOR_SCHEMES)[number];

/** Where the app keeps the person's choice. */
export type ColorSchemeStorage = {
  read: () => ColorScheme;
  write: (scheme: ColorScheme) => void;
};

export type ColorSchemeControls = {
  /** Paints the stored choice; call it once, at module scope in the root layout. */
  applyStoredColorScheme: () => void;
  /** The colour scheme, live, from Uniwind. */
  useColorScheme: () => {
    /** The theme painted: under `system`, the system's scheme. */
    colorScheme: ThemeName;
    /** The person's choice, `system` included: what a picker ticks. */
    // `ThemeName` is `string` until the app's generated Uniwind types narrow it to its themes.
    // oxlint-disable-next-line typescript/no-redundant-type-constituents
    selectedScheme: ThemeName | "system";
    isDark: boolean;
    /** Stores the choice, then paints it. */
    setColorScheme: (scheme: ColorScheme) => void;
  };
};

export function createColorScheme(storage: ColorSchemeStorage): ColorSchemeControls {
  // The one writer: the stored choice and the painted one never drift apart.
  const setColorScheme = (scheme: ColorScheme) => {
    storage.write(scheme);
    Uniwind.setTheme(scheme);
  };

  return {
    applyStoredColorScheme: () => {
      Uniwind.setTheme(storage.read());
    },
    useColorScheme: () => {
      const { theme, hasAdaptiveThemes } = useUniwind();
      return {
        colorScheme: theme,
        selectedScheme: hasAdaptiveThemes ? "system" : theme,
        isDark: theme === "dark",
        setColorScheme,
      };
    },
  };
}
