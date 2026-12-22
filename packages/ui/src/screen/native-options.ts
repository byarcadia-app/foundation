import { useMemo } from "react";

import { useLiquidGlass } from "#src/buttons/use-liquid-glass.ts";
import { usePaletteColor } from "#src/palette/use-palette-color.ts";

/**
 * What a native bar stands on: `default` leaves its background to the system, `clear` shows the
 * screen's ground through it, `sheet` paints the bar and the screens under it in the overlay, and
 * `clear-sheet` paints only the screens in the overlay and shows it through the bar.
 */
export type BarVariant = "default" | "clear" | "sheet" | "clear-sheet";

/** The part of a native header's options that colours its title, back button, tint and ground. */
export type BarOptions = {
  headerBackButtonDisplayMode: "minimal";
  headerTintColor: string | undefined;
  headerTitleStyle: { color: string | undefined };
  headerLargeTitleStyle: { color: string | undefined };
  /** On `clear` and `clear-sheet`. */
  headerTransparent?: true;
  /** On every variant but `default`: they draw no hairline. */
  headerShadowVisible?: false;
  /** On `sheet`. */
  headerStyle?: { backgroundColor: string | undefined };
  /** On `sheet` and `clear-sheet`. */
  contentStyle?: { backgroundColor: string | undefined };
};

/** The part of a native header's options that colours its search field. */
export type SearchBarOptions = {
  headerSearchBarOptions: {
    tintColor: string | undefined;
    textColor: string | undefined;
    hintTextColor: string | undefined;
  };
};

/** What a native bar draws behind its title: nothing, a blur, or the system's glass. */
export type BarMaterial = {
  headerTransparent: boolean;
  headerBlurEffect: "systemChromeMaterial" | undefined;
};

/** What the app picks for a form sheet. */
export type FormSheetConfig = {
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
export type FormSheetOptions = {
  presentation: "formSheet";
  sheetAllowedDetents: "fitToContents" | number[];
  sheetGrabberVisible: boolean;
  sheetCornerRadius: number | undefined;
  contentStyle: { backgroundColor: string | undefined };
};

/** The title, back button and tint of a native header, in the theme's foreground, on its ground. */
export function useBarOptions({ variant = "default" }: { variant?: BarVariant } = {}): BarOptions {
  const color = usePaletteColor("--color-foreground");
  const overlay = usePaletteColor("--color-overlay");
  return useMemo(
    () => ({
      headerBackButtonDisplayMode: "minimal",
      headerTintColor: color,
      headerTitleStyle: { color },
      headerLargeTitleStyle: { color },
      ...groundOptions(variant, overlay),
    }),
    [color, overlay, variant],
  );
}

function groundOptions(variant: BarVariant, overlay: string | undefined): Partial<BarOptions> {
  switch (variant) {
    case "default":
      return {};
    case "clear":
      return { headerTransparent: true, headerShadowVisible: false };
    case "sheet":
      return {
        headerStyle: { backgroundColor: overlay },
        headerShadowVisible: false,
        contentStyle: { backgroundColor: overlay },
      };
    case "clear-sheet":
      return {
        headerTransparent: true,
        headerShadowVisible: false,
        contentStyle: { backgroundColor: overlay },
      };
  }
}

/** The tint, text and hint colours of a header's search field, from the theme. */
export function useSearchBarOptions(): SearchBarOptions {
  const tintColor = usePaletteColor("--color-accent");
  const textColor = usePaletteColor("--color-foreground");
  const hintTextColor = usePaletteColor("--color-muted");
  return useMemo(
    () => ({ headerSearchBarOptions: { tintColor, textColor, hintTextColor } }),
    [tintColor, textColor, hintTextColor],
  );
}

/**
 * The bar's material for a screen whose content scrolls under it (`isCovering`) or does not.
 * Under Liquid Glass the system draws the bar over the content and a blur would double it; below
 * iOS 26, or under Reduce Transparency, the covering bar takes a system blur.
 */
export function useBarMaterial(isCovering: boolean): BarMaterial {
  const isGlass = useLiquidGlass();
  return barMaterial(isCovering, isGlass);
}

/** `useBarMaterial` for a caller that already knows whether Liquid Glass renders. */
export function barMaterial(isCovering: boolean, isGlass: boolean): BarMaterial {
  return {
    headerTransparent: isCovering,
    headerBlurEffect: isCovering && !isGlass ? "systemChromeMaterial" : undefined,
  };
}

/**
 * The `options` of a form sheet screen. The corner radius stays the app's; the title and the
 * toolbar are its own options.
 */
export function useFormSheetOptions({
  cornerRadius,
  detents = "fitToContents",
  hasGrabber = true,
}: FormSheetConfig = {}): FormSheetOptions {
  const backgroundColor = usePaletteColor("--color-overlay");
  return useMemo(
    () => ({
      presentation: "formSheet",
      sheetAllowedDetents: detents === "fitToContents" ? detents : [...detents],
      sheetGrabberVisible: hasGrabber,
      sheetCornerRadius: cornerRadius,
      contentStyle: { backgroundColor },
    }),
    [cornerRadius, detents, hasGrabber, backgroundColor],
  );
}
