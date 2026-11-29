import { cn } from "heroui-native";
import { useRef, useState } from "react";
import type { ReactNode } from "react";
import { View } from "react-native";
import type { LayoutChangeEvent } from "react-native";
import { KeyboardAwareScrollView, KeyboardStickyView } from "react-native-keyboard-controller";
import type { KeyboardAwareScrollViewRef } from "react-native-keyboard-controller";
import { useAnimatedScrollHandler, useDerivedValue, useSharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { withUniwind } from "uniwind";

import { FOOTER_FADE, FooterLayer } from "./footer-layer.tsx";
import { HeaderScrollContext } from "./header-scroll.ts";
import type { ScreenLayoutProps, ScreenPadding } from "./screen-layout.types.ts";
import { ScrollFade } from "./scroll-fade.tsx";
import { KeyboardSqueezeContext, useKeyboardBlock } from "./use-keyboard-block.ts";

/** Third-party views: Uniwind's wrap turns each `{name}ClassName` into `{name}Style`. */
const StyledKeyboardAwareScrollView = withUniwind(KeyboardAwareScrollView);
const StyledKeyboardStickyView = withUniwind(KeyboardStickyView);

/**
 * One whole literal per axis, chosen by key and joined: `cn` cannot merge `*-safe-*` classes, and
 * no axis ever gets two. `pager` has no gutter, so the pages below it stay edge to edge.
 */
const GUTTER = {
  tabbed: "px-4",
  standalone: "px-4",
  pager: "",
  step: "px-6",
} satisfies Record<ScreenPadding, string>;

/** Dropped under a flow `header`, which takes the inset; a `step` page sits under its pager's. */
const TOP_INSET = {
  tabbed: "pt-safe-offset-4",
  standalone: "pt-safe-offset-4",
  pager: "pt-safe-offset-4",
  step: "",
} satisfies Record<ScreenPadding, string>;

/** A header sits at the bare inset. */
const HEADER_INSET = "pt-safe";

/**
 * `footed` is what is left once the `footer` takes the inset: a gap, not an inset. A tab screen's
 * inset clears the tab bar; `pager` has none, since bottom padding above a pager breaks its pages.
 */
const BOTTOM_INSET = {
  tabbed: { bare: "pb-safe-offset-24", footed: "pb-4" },
  standalone: { bare: "pb-safe-offset-8", footed: "pb-4" },
  pager: { bare: "", footed: "" },
  step: { bare: "pb-safe-offset-8", footed: "pb-4" },
} satisfies Record<ScreenPadding, { bare: string; footed: string }>;

/**
 * The footer carries the gutter its content may not. Under a CTA the inset is `or`, never
 * `offset`: the home indicator's inset, or the gutter as a floor on a device without one.
 */
const FOOTER_PADDING = {
  tabbed: "px-4 pt-4 pb-safe-offset-24",
  standalone: "px-4 pt-4 pb-safe-or-4",
  pager: "px-6 pt-4 pb-safe-or-6",
  step: "px-6 pt-4 pb-safe-or-6",
} satisfies Record<ScreenPadding, string>;

const FAB_INSET = {
  tabbed: "bottom-safe-offset-24",
  standalone: "bottom-safe-offset-8",
  pager: "bottom-safe-offset-8",
  step: "bottom-safe-offset-8",
} satisfies Record<ScreenPadding, string>;

/** Between a focused input and the keyboard; over a lifted footer it clears the footer's fade. */
const KEYBOARD_GAP = 8;

/**
 * The content padding of a shape. The scaffold puts it on its own content; a child that is itself
 * the scroll view (`scrolls="child"`) carries it on its content container.
 */
export function screenContentClasses(
  padding: ScreenPadding,
  { flowHeader = false, footer = false }: { flowHeader?: boolean; footer?: boolean } = {},
): string {
  return (
    cn(
      GUTTER[padding],
      flowHeader ? "" : TOP_INSET[padding],
      BOTTOM_INSET[padding][footer ? "footed" : "bare"],
    ) ?? ""
  );
}

/**
 * A screen's frame: its insets per shape, the keyboard, a footer that rides it, a flow or floating
 * header, a FAB and a background. The README's ScreenLayout section holds the shapes and the traps.
 */
export function ScreenLayout({
  children,
  padding,
  scrolls = true,
  header,
  headerMode = "flow",
  scrollOffset,
  keyboardBlock,
  footer,
  fab,
  background,
  className,
  contentContainerClassName,
  footerClassName,
  testID,
}: ScreenLayoutProps): ReactNode {
  const { bottom } = useSafeAreaInsets();
  const [footerHeight, setFooterHeight] = useState(0);
  const [headerHeight, setHeaderHeight] = useState(0);

  const hasHeader = Boolean(header);
  const hasFooter = Boolean(footer);
  const isHeaderFloating = hasHeader && headerMode === "floating";
  const hasFlowHeader = hasHeader && !isHeaderFloating;

  const contentClasses = cn(
    "gap-6",
    screenContentClasses(padding, {
      flowHeader: hasFlowHeader,
      footer: hasFooter,
    }),
    contentContainerClassName,
  );

  /**
   * A floating header takes no room, so the content reserves its measured height over the top inset.
   * Withheld until measured: a zero would override the inset and put the first frame under the bar.
   */
  const headerReserve =
    isHeaderFloating && headerHeight > 0 ? { paddingTop: headerHeight } : undefined;

  /** The footer's own inset collapses while lifted, so only the rest still covers the input. */
  const liftedFooterHeight = Math.max(footerHeight - bottom, 0);
  const keyboardCover = hasFooter ? liftedFooterHeight + FOOTER_FADE : KEYBOARD_GAP;

  const onFooterLayout = (event: LayoutChangeEvent) => {
    setFooterHeight(event.nativeEvent.layout.height);
  };

  const onHeaderLayout = (event: LayoutChangeEvent) => {
    setHeaderHeight(event.nativeEvent.layout.height);
  };

  const scrollRef = useRef<KeyboardAwareScrollViewRef>(null);
  const scrollY = useSharedValue(0);
  const contentHeight = useSharedValue(0);
  const viewportHeight = useSharedValue(0);
  const remaining = useDerivedValue(
    () => contentHeight.get() - viewportHeight.get() - scrollY.get(),
  );
  const hasScrollFade = hasFooter && scrolls === true;
  // A floating header reads the offset through context, as a `ScrollHeader` does.
  const readsScroll =
    scrollOffset !== undefined || keyboardBlock !== undefined || hasScrollFade || isHeaderFloating;

  // The scroll view renders Reanimated's and spreads the rest of its props onto it, so a worklet lands.
  const onScroll = useAnimatedScrollHandler((event) => {
    scrollY.set(event.contentOffset.y);
    scrollOffset?.set(event.contentOffset.y);
  });

  const squeeze = useKeyboardBlock(keyboardBlock, {
    scrollRef,
    scrollY,
    topCover: isHeaderFloating ? headerHeight : 0,
    bottomCover: keyboardCover,
  });

  return (
    <View className={cn("flex-1 bg-background", className) ?? ""} testID={testID}>
      {/* First, so it lies under every other slot. */}
      {background}

      {hasFlowHeader ? <View className={HEADER_INSET}>{header}</View> : null}

      {scrolls === true ? (
        <StyledKeyboardAwareScrollView
          ref={scrollRef}
          bottomOffset={keyboardCover}
          className="flex-1"
          contentContainerClassName={cn("grow", contentClasses) ?? ""}
          contentContainerStyle={headerReserve}
          onScroll={readsScroll ? onScroll : undefined}
          onContentSizeChange={
            hasScrollFade
              ? (_width: number, height: number) => {
                  contentHeight.set(height);
                }
              : undefined
          }
          onLayout={
            hasScrollFade
              ? (event: LayoutChangeEvent) => {
                  viewportHeight.set(event.nativeEvent.layout.height);
                }
              : undefined
          }
          // The insets above are the scaffold's; iOS adding its own would count the top one twice.
          contentInsetAdjustmentBehavior="never"
          keyboardDismissMode="interactive"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <KeyboardSqueezeContext value={squeeze}>{children}</KeyboardSqueezeContext>
        </StyledKeyboardAwareScrollView>
      ) : (
        <View
          className={
            cn("flex-1", scrolls === "child" ? contentContainerClassName : contentClasses) ?? ""
          }
          style={headerReserve}>
          {children}
        </View>
      )}

      {/* Over the content, and `box-none` so a drag between the chrome's nodes still scrolls. */}
      {isHeaderFloating ? (
        <View
          className={cn("absolute inset-x-0 top-0", HEADER_INSET) ?? ""}
          onLayout={onHeaderLayout}
          pointerEvents="box-none">
          <HeaderScrollContext value={scrollY}>{header}</HeaderScrollContext>
        </View>
      ) : null}

      {hasFooter ? (
        <StyledKeyboardStickyView
          className={cn(FOOTER_PADDING[padding], footerClassName) ?? ""}
          offset={{ opened: bottom }}
          onLayout={onFooterLayout}>
          {hasScrollFade ? <ScrollFade remaining={remaining} /> : null}
          {/* Before the footer, so the footer paints over its own layer. */}
          <FooterLayer />
          {footer}
        </StyledKeyboardStickyView>
      ) : null}

      {fab ? (
        <View
          className={cn("absolute inset-x-4 items-end", FAB_INSET[padding]) ?? ""}
          pointerEvents="box-none">
          {fab}
        </View>
      ) : null}
    </View>
  );
}
