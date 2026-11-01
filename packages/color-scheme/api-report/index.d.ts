import { ThemeName } from "uniwind";
//#region src/create-color-scheme.d.ts
/** The choices a picker offers, in its order. `system` is no choice: the scheme follows the system. */
export declare const COLOR_SCHEMES: readonly ["system", "light", "dark"];
type ColorScheme = (typeof COLOR_SCHEMES)[number];
/** Where the app keeps the person's choice. */
type ColorSchemeStorage = {
  read: () => ColorScheme;
  write: (scheme: ColorScheme) => void;
};
type ColorSchemeConfig = {
  storage: ColorSchemeStorage;
};
type ColorSchemeState = {
  /** The theme painted: under `system`, the system's scheme. */
  colorScheme: ThemeName;
  /** The person's choice, `system` included: what a picker ticks. */
  selectedScheme: ThemeName | "system";
  isDark: boolean;
  setColorScheme: (scheme: ColorScheme) => void;
};
type ColorSchemeControls = {
  /** Paints the stored choice; call it once, at module scope in the root layout. */
  applyStoredColorScheme: () => void;
  /** Stores the choice, then paints it. */
  setColorScheme: (scheme: ColorScheme) => void;
  /** The colour scheme, live, from Uniwind. */
  useColorScheme: () => ColorSchemeState;
};
export declare function createColorScheme({ storage }: ColorSchemeConfig): ColorSchemeControls;
//#endregion
export type { ColorScheme, ColorSchemeConfig, ColorSchemeControls, ColorSchemeState, ColorSchemeStorage };