import { createContext, useCallback, useContext, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { View } from "react-native";
import type { LayoutChangeEvent } from "react-native";

import { IconButton } from "#src/buttons/icon-button.tsx";
import { ScrollHeader } from "#src/screen/scroll-header.tsx";
import type { HeaderEdge } from "#src/screen/soft-edge.tsx";

/** What stands at the end: the × and what goes with it, or `end` where the band draws no ×. */
type SheetBandTrailing =
  | {
      canClose?: true;
      /** VoiceOver's label of the ×. */
      closeLabel: string;
      onClose: () => void;
      end?: never;
    }
  | {
      canClose: false;
      closeLabel?: never;
      onClose?: never;
      /** What sits at the end in place of the ×: an action, such as "+" on a list. */
      end?: ReactNode;
    };

export type SheetBandProps = SheetBandTrailing & {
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
export type LargeTitleProps = {
  onLayout?: (event: LayoutChangeEvent) => void;
  accessibilityElementsHidden?: boolean;
  importantForAccessibility?: "auto" | "no-hide-descendants";
};

export type SheetTitle = {
  /** Spread on `SheetBand`. */
  band: Required<
    Pick<SheetBandProps, "titleArrivalOffset" | "onTitleArrivedChange" | "onBandLayout">
  >;
  /** Spread on the large title. */
  largeTitle: LargeTitleProps;
  /** On a wrapper the large title sits in, so the wrapper's `y` joins the title's. */
  onParentLayout: (event: LayoutChangeEvent) => void;
};

/**
 * Ties a sheet's large title to its band: the title's bottom edge is where the band's title starts
 * to arrive, and VoiceOver skips the large title while the band's holds it.
 */
export function useSheetTitle(): SheetTitle {
  const [parentTop, setParentTop] = useState(0);
  const [bandHeight, setBandHeight] = useState(0);
  const [bottom, setBottom] = useState(0);
  const [hasArrived, setHasArrived] = useState(false);

  const onBandLayout = useCallback((event: LayoutChangeEvent) => {
    setBandHeight(event.nativeEvent.layout.height);
  }, []);
  const onLayout = useCallback((event: LayoutChangeEvent) => {
    const { y, height } = event.nativeEvent.layout;
    setBottom(y + height);
  }, []);
  const onParentLayout = useCallback((event: LayoutChangeEvent) => {
    setParentTop(event.nativeEvent.layout.y);
  }, []);

  const largeTitle = useMemo<LargeTitleProps>(
    () => ({
      onLayout,
      accessibilityElementsHidden: hasArrived,
      importantForAccessibility: hasArrived ? "no-hide-descendants" : "auto",
    }),
    [onLayout, hasArrived],
  );

  return {
    band: {
      // The content is padded by the band's height, which the offset leaves out.
      titleArrivalOffset: Math.max(0, parentTop + bottom - bandHeight),
      onTitleArrivedChange: setHasArrived,
      onBandLayout,
    },
    largeTitle,
    onParentLayout,
  };
}

/** What `useLargeTitle` returns: the large title's props, and its wrapper's `onParentLayout`. */
export type LargeTitle = {
  largeTitle: LargeTitleProps;
  onParentLayout?: (event: LayoutChangeEvent) => void;
};

const LargeTitleContext = createContext<LargeTitle>({ largeTitle: {} });

/** Hands a sheet's large title props to the title its screen draws. */
export function LargeTitleProvider({
  value,
  children,
}: {
  value: LargeTitle;
  children: ReactNode;
}): ReactNode {
  return <LargeTitleContext value={value}>{children}</LargeTitleContext>;
}

/**
 * The props a large title spreads, and its wrapper's `onParentLayout`, from the `SettingsSheet`
 * around it; outside one, no props.
 */
export function useLargeTitle(): LargeTitle {
  return useContext(LargeTitleContext);
}

/**
 * The header of a page sheet, for a `ScreenLayout` with `padding="sheet"` and
 * `headerMode="floating"`: `start` and the glass ×, or `end`, in a row at the sheet's top, over the
 * band that fades in as the content scrolls under it, with the sheet's title arriving in it.
 */
export function SheetBand({
  title,
  titleArrivalOffset,
  onBandLayout,
  onTitleArrivedChange,
  start,
  headerEdge,
  ...trailing
}: SheetBandProps): ReactNode {
  // 14 pt above and below the 44 pt ×: iOS 26's glass grows while pressed, and the grown circle
  // meets neither the sheet's top edge nor the band's hairline.
  const row = (
    <View
      onLayout={onBandLayout}
      pointerEvents="box-none"
      className="min-h-18 flex-row items-center justify-between px-3.5 py-3.5">
      <View>{start}</View>
      {trailing.canClose === false ? (
        <View>{trailing.end}</View>
      ) : (
        <IconButton
          icon="xmark"
          accessibilityLabel={trailing.closeLabel}
          onPress={trailing.onClose}
        />
      )}
    </View>
  );

  const edge = headerEdge === undefined ? {} : { headerEdge };

  return title === undefined ? (
    <ScrollHeader {...edge}>{row}</ScrollHeader>
  ) : (
    <ScrollHeader
      {...edge}
      title={title}
      {...(titleArrivalOffset === undefined ? {} : { titleArrivalOffset })}
      {...(onTitleArrivedChange === undefined ? {} : { onTitleArrivedChange })}>
      {row}
    </ScrollHeader>
  );
}
