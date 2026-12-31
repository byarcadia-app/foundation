import { cn } from "heroui-native";
import type { ReactNode } from "react";
import { ScrollView, View } from "react-native";

import { useFittedSheet } from "./fitted-sheet.ts";
import { useSideInsets } from "./side-insets.ts";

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

export type SheetFrameProps = SheetFrameBase & (FillingSheet | FittedSheet);

/**
 * The frame of a native sheet: its content stands clear of the side insets, and a fitted sheet's
 * footer clear of the home indicator and the keyboard. The sheet's ground is the `Stack`'s.
 */
export function SheetFrame(props: SheetFrameProps): ReactNode {
  return props.fits === "content" ? <FittedFrame {...props} /> : <FillingFrame {...props} />;
}

function FillingFrame({ children, testID }: SheetFrameBase): ReactNode {
  const { sideInsets, onScreenLayout } = useSideInsets(true);

  return (
    <View
      className="flex-1"
      style={{ paddingLeft: sideInsets.left, paddingRight: sideInsets.right }}
      onLayout={onScreenLayout}
      testID={testID}>
      {children}
    </View>
  );
}

function FittedFrame({
  children,
  testID,
  barHeight = 0,
  footer,
  contentContainerClassName,
  footerClassName,
}: SheetFrameBase & FittedSheet): ReactNode {
  const { sideInsets, maxHeight, insetBelow, onSheetLayout } = useFittedSheet();
  // With no footer the content scrolls on to the sheet's edge, and its end stands clear of it. The
  // margin takes back what the padding adds, so the sheet stays as tall as its content.
  const overhang = footer ? 0 : insetBelow;

  return (
    <View
      style={{
        maxHeight,
        paddingTop: barHeight,
        paddingLeft: sideInsets.left,
        paddingRight: sideInsets.right,
      }}
      onLayout={onSheetLayout}
      testID={testID}>
      {/* react-native-screens stretches a scroll view that stands directly in a sheet. */}
      <View collapsable={false} className="shrink" style={{ marginBottom: -overhang }}>
        <ScrollView
          alwaysBounceVertical={false}
          className="shrink grow-0"
          contentContainerStyle={{ paddingBottom: overhang }}
          keyboardShouldPersistTaps="handled">
          {/* The app's classes stand inside, so a `pb-` of its own adds to the overhang. */}
          <View className={cn("gap-6 px-4 pt-4 pb-4", contentContainerClassName) || ""}>
            {children}
          </View>
        </ScrollView>
      </View>
      {footer ? (
        <View className={cn("px-4 pt-4 pb-4", footerClassName) || ""}>{footer}</View>
      ) : null}
    </View>
  );
}
