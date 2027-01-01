import { cn } from "heroui-native";
import { useCallback, useContext, useImperativeHandle, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { View } from "react-native";
import type { LayoutChangeEvent, ViewStyle } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import type { KeyboardAwareScrollViewRef } from "react-native-keyboard-controller";
import Animated, {
  useAnimatedScrollHandler,
  useDerivedValue,
  useSharedValue,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { withUniwind } from "uniwind";

import { useToastPlace, useToastRoomOver } from "#src/feedback/toast/toast-placing.ts";
import { SheetEndContext, useToastAnchorIn } from "#src/feedback/toast/use-toast-anchor.ts";
import { useUi } from "#src/provider/ui-provider.tsx";

import { ScreenAroundContext, useClearOfToast } from "./clear-of-toast.ts";
import { FOOTER_FADE } from "./footer-layer.tsx";
import { HeaderScrollContext } from "./header-scroll.ts";
import type { HeaderScroll } from "./header-scroll.ts";
import { ScreenFooter, SheetFooter } from "./screen-footer.tsx";
import { SHEET_GROUND } from "./screen-ground.ts";
import type { ScreenLayoutProps, ScreenPadding } from "./screen-layout.types.ts";
import { ScreenScrollContext } from "./screen-scroll.ts";
import type { ScreenScroll } from "./screen-scroll.ts";
import { useSheetEnd } from "./sheet-end.ts";
import { useSideInsets } from "./side-insets.ts";
import { KeyboardSqueezeContext, useKeyboardBlock } from "./use-keyboard-block.ts";

/** A third-party view: Uniwind's wrap turns each `{name}ClassName` into `{name}Style`. */
const StyledKeyboardAwareScrollView = withUniwind(KeyboardAwareScrollView);

/**
 * One whole literal per axis, chosen by key and joined: `cn` cannot merge `*-safe-*` classes, and
 * no axis ever gets two. `pager` has no gutter, so the pages below it stay edge to edge.
 */
const GUTTER = {
  tabbed: "px-4",
  standalone: "px-4",
  pager: "",
  step: "px-6",
  sheet: "px-4",
} satisfies Record<ScreenPadding, string>;

/**
 * Whether the content takes the side insets. A pager's pages run edge to edge, and each `step` page
 * takes them itself; every other slot of every shape takes them.
 */
const CONTENT_TAKES_SIDES = {
  tabbed: true,
  standalone: true,
  pager: false,
  step: true,
  sheet: true,
} satisfies Record<ScreenPadding, boolean>;

/**
 * Dropped under a flow `header`, which takes the inset; a `step` page sits under its pager's. A
 * page sheet starts below the status bar, so the window's inset would push its content down.
 */
const TOP_INSET = {
  tabbed: "pt-safe-offset-4",
  standalone: "pt-safe-offset-4",
  pager: "pt-safe-offset-4",
  step: "",
  sheet: "",
} satisfies Record<ScreenPadding, string>;

/** The gutter `TOP_INSET` adds to the inset. */
const TOP_GUTTER = 16;

/** UIKit's navigation bar without a large title: 54 pt with Liquid Glass, 44 pt before it. */
const NATIVE_BAR = 54;

/** `TOP_INSET` where a header above the content takes it. */
const NO_TOP_INSET = "";

/**
 * Whether a header sits at the bare top inset, `pt-safe`, which a floating band climbs out of by
 * the inset's height; a sheet's header sits at its top edge.
 */
const HEADER_TAKES_INSET = {
  tabbed: true,
  standalone: true,
  pager: true,
  step: true,
  sheet: false,
} satisfies Record<ScreenPadding, boolean>;

/**
 * `footed` is what is left once the `footer` takes the inset: a gap, not an inset. A tab screen's
 * inset clears the tab bar; `pager` has none, since bottom padding above a pager breaks its pages.
 */
const BOTTOM_INSET = {
  tabbed: { bare: "pb-safe-offset-24", footed: "pb-4" },
  standalone: { bare: "pb-safe-offset-8", footed: "pb-4" },
  pager: { bare: "", footed: "" },
  step: { bare: "pb-safe-offset-8", footed: "pb-4" },
  sheet: { bare: "pb-safe-offset-8", footed: "pb-4" },
} satisfies Record<ScreenPadding, { bare: string; footed: string }>;

/**
 * `bare` under a native header, where iOS adds the bottom safe area to the scroll view itself:
 * the shape's own room above it, and nothing twice.
 */
const BOTTOM_ROOM = {
  tabbed: "pb-24",
  standalone: "pb-8",
  pager: "",
  step: "pb-8",
  sheet: "pb-8",
} satisfies Record<ScreenPadding, string>;

/**
 * The footer carries the gutter its content may not. Under a CTA the inset is `or`, never
 * `offset`: the home indicator's inset, or the gutter as a floor on a device without one.
 */
const FOOTER_PADDING = {
  tabbed: "px-4 pt-4 pb-safe-offset-24",
  standalone: "px-4 pt-4 pb-safe-or-4",
  pager: "px-6 pt-4 pb-safe-or-6",
  step: "px-6 pt-4 pb-safe-or-6",
  sheet: "px-4 pt-4 pb-safe-or-4",
} satisfies Record<ScreenPadding, string>;

const FAB_INSET = {
  tabbed: "bottom-safe-offset-24",
  standalone: "bottom-safe-offset-8",
  pager: "bottom-safe-offset-8",
  step: "bottom-safe-offset-8",
  sheet: "bottom-safe-offset-8",
} satisfies Record<ScreenPadding, string>;

/** Between a focused input and the keyboard; over a lifted footer it clears the footer's fade. */
const KEYBOARD_GAP = 8;

/**
 * The content padding of a shape. The scaffold puts it on its own content; a child that is itself
 * the scroll view (`scrolls="child"`) takes it from `useScreenScroll`.
 */
export function screenContentClasses(
  padding: ScreenPadding,
  {
    flowHeader = false,
    footer = false,
    nativeHeader = false,
  }: { flowHeader?: boolean; footer?: boolean; nativeHeader?: boolean } = {},
): string {
  const bare = nativeHeader ? BOTTOM_ROOM[padding] : BOTTOM_INSET[padding].bare;
  return (
    cn(
      GUTTER[padding],
      flowHeader || nativeHeader ? NO_TOP_INSET : TOP_INSET[padding],
      footer ? BOTTOM_INSET[padding].footed : bare,
    ) || ""
  );
}

/**
 * A screen's frame: its insets per shape, the keyboard, a footer that rides it, a flow or floating
 * header, a FAB and a background. It draws no root view, so the scroll view stands first in the
 * screen and a native large title collapses; the `Stack` draws the screen's background.
 */
export function ScreenLayout(props: ScreenLayoutProps): ReactNode {
  const {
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
  } = props;
  const ownScroll = props.scrolls === false || props.scrolls === "child" ? undefined : props;

  const { headerShownContext, glass } = useUi("ScreenLayout");
  const hasNativeHeader = useContext(headerShownContext);
  const { top, bottom } = useSafeAreaInsets();
  const { sideInsets, onScreenLayout } = useSideInsets(padding === "sheet");
  const [footerHeight, setFooterHeight] = useState(0);
  const [headerHeight, setHeaderHeight] = useState(0);

  const hasHeader = Boolean(header);
  const hasFooter = Boolean(footer);
  const isHeaderFloating = hasHeader && headerMode === "floating";
  const hasFlowHeader = hasHeader && !isHeaderFloating;
  const headerTakesInset = HEADER_TAKES_INSET[padding] && !hasNativeHeader;
  const headerInset = headerTakesInset ? "pt-safe" : "";

  // A native header takes the top inset, as a flow header does. iOS adds no bottom inset to a screen
  // that does not scroll, so that one stays.
  const contentClasses = cn(
    "gap-6",
    screenContentClasses(padding, {
      flowHeader: hasFlowHeader || hasNativeHeader,
      footer: hasFooter,
      nativeHeader: hasNativeHeader && scrolls !== false,
    }),
    contentContainerClassName,
  );

  /**
   * A floating header takes no room, so the content reserves its measured height over the top inset.
   * Withheld until measured: a zero would override the inset and put the first frame under the bar.
   */
  const reservedHeight = isHeaderFloating ? headerHeight : 0;
  const headerReserve = useMemo(
    () => (reservedHeight > 0 ? { paddingTop: reservedHeight } : undefined),
    [reservedHeight],
  );

  // A margin, so an app's gutter, a padding class, adds to it: `cn` cannot merge `*-safe-*` classes.
  const sideMargin = useMemo(
    () =>
      sideInsets.left === 0 && sideInsets.right === 0
        ? undefined
        : { marginLeft: sideInsets.left, marginRight: sideInsets.right },
    [sideInsets],
  );
  const contentMargin = CONTENT_TAKES_SIDES[padding] ? sideMargin : undefined;
  const contentStyle = useMemo(
    () =>
      headerReserve === undefined && contentMargin === undefined
        ? undefined
        : { ...contentMargin, ...headerReserve },
    [headerReserve, contentMargin],
  );

  // The footer is absolute, so what scrolls or stands above it ends at its measured top edge.
  const footerRoom = useMemo(
    () => (hasFooter && footerHeight > 0 ? { marginBottom: footerHeight } : undefined),
    [hasFooter, footerHeight],
  );

  /** The footer's own inset collapses while lifted, so only the rest still covers the input. */
  const liftedFooterHeight = Math.max(footerHeight - bottom, 0);
  const keyboardCover = hasFooter ? liftedFooterHeight + FOOTER_FADE : KEYBOARD_GAP;

  const isSheet = padding === "sheet";
  const { sheetEnd, isFitted, onSheetLayout } = useSheetEnd(glass.isReady);
  const fabAnchor = useToastAnchorIn(isSheet ? sheetEnd : null);

  // Inside a native tab the bottom inset ends at the top of the tab bar.
  const footerEnd = isSheet ? footerHeight * sheetEnd.scale + sheetEnd.below : footerHeight;
  const screenEnd = hasFooter ? Math.max(footerEnd, bottom) : bottom;
  useToastPlace(screenEnd);
  const toastRoom = useToastRoomOver(screenEnd);
  const toastInset = useMemo(
    () => (toastRoom > 0 ? { bottom: toastRoom } : undefined),
    [toastRoom],
  );

  const takesTopInset = TOP_INSET[padding] !== "" && !hasFlowHeader && !hasNativeHeader;
  const { contentRef, liftStyle, screenAround } = useClearOfToast({
    sheet: isSheet ? sheetEnd.view : null,
    room: reservedHeight > 0 ? reservedHeight : takesTopInset ? top + TOP_GUTTER : 0,
    // The content gives a fitted sheet its height, and a pager's pages move on their own.
    isStill: isFitted || padding === "pager" || scrolls === "child",
    nativeHeaderEnd: hasNativeHeader ? top + NATIVE_BAR : 0,
  });

  const onFooterLayout = (event: LayoutChangeEvent) => {
    setFooterHeight(event.nativeEvent.layout.height);
  };

  const onHeaderLayout = (event: LayoutChangeEvent) => {
    setHeaderHeight(event.nativeEvent.layout.height);
  };

  const scrollViewRef = useRef<KeyboardAwareScrollViewRef>(null);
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

  // A child scroll view mounts at rest and says so with no `onScroll`, only with its first layout.
  const [childViews] = useState(() => new WeakSet());
  const onChildLayout = useCallback(
    ({ target }: LayoutChangeEvent) => {
      // A resize repeats a view; under a native header iOS keeps the offset, whose rest is below 0.
      if (!(target instanceof Object) || childViews.has(target)) {
        return;
      }
      childViews.add(target);
      if (!hasNativeHeader) {
        scrollY.set(0);
        scrollOffset?.set(0);
      }
    },
    [childViews, hasNativeHeader, scrollY, scrollOffset],
  );

  useImperativeHandle(
    ownScroll?.scrollRef,
    () => ({
      scrollTo: ({ y, animated }) => {
        scrollViewRef.current?.scrollTo({
          y: Math.max(y - reservedHeight, 0),
          ...(animated === undefined ? {} : { animated }),
        });
      },
    }),
    [reservedHeight],
  );

  const squeeze = useKeyboardBlock(keyboardBlock, {
    scrollRef: scrollViewRef,
    scrollY,
    topCover: reservedHeight,
    bottomCover: keyboardCover,
  });

  const groundToken = padding === "sheet" ? SHEET_GROUND : "--color-background";
  const headerScroll = useMemo<HeaderScroll>(
    () => ({
      offset: scrollY,
      insets: { top: headerTakesInset ? top : 0, ...sideInsets },
      screenClassName: className,
      groundToken,
    }),
    [scrollY, headerTakesInset, top, sideInsets, className, groundToken],
  );
  const insetAdjustment = hasNativeHeader ? "automatic" : "never";
  // No `gap-6`, which would space a list's rows.
  const childContentClassName =
    cn(
      screenContentClasses(padding, {
        flowHeader: hasFlowHeader,
        footer: hasFooter,
        nativeHeader: hasNativeHeader,
      }),
      contentContainerClassName,
    ) || "";
  const childScroll = useMemo<ScreenScroll>(
    () => ({
      onScroll,
      onLayout: onChildLayout,
      contentContainerStyle: contentStyle,
      contentContainerClassName: childContentClassName,
      contentInsetAdjustmentBehavior: insetAdjustment,
      ...(toastInset === undefined ? {} : { contentInset: toastInset }),
      ...(footerRoom === undefined ? {} : { style: footerRoom }),
      ...(className === undefined ? {} : { className }),
      ...(testID === undefined ? {} : { testID }),
    }),
    [
      onScroll,
      onChildLayout,
      contentStyle,
      childContentClassName,
      insetAdjustment,
      toastInset,
      footerRoom,
      className,
      testID,
    ],
  );

  const onContentSizeChange = (width: number, height: number) => {
    contentHeight.set(height);
    ownScroll?.onContentSizeChange?.(width, height);
  };

  const footerProps = {
    children: footer,
    className: cn("absolute inset-x-0 bottom-0", FOOTER_PADDING[padding], footerClassName) || "",
    bottomInset: bottom,
    sideInsets,
    sideMargin,
    remaining: hasScrollFade ? remaining : undefined,
    onLayout: onFooterLayout,
  };

  const slots = (
    <ScreenAroundContext value={screenAround}>
      {/* First, so it lies under every other slot. */}
      {background}

      {hasFlowHeader ? (
        <View className={headerInset} style={sideMargin}>
          {header}
        </View>
      ) : null}

      {scrolls === true ? (
        <StyledKeyboardAwareScrollView
          ref={scrollViewRef}
          innerViewRef={contentRef}
          bottomOffset={keyboardCover}
          className={cn("flex-1", className) || ""}
          // SAFETY: typed for a plain `ScrollView`, it hands its style on to Reanimated's.
          // oxlint-disable-next-line typescript/no-unsafe-type-assertion
          style={[footerRoom, liftStyle as ViewStyle]}
          testID={testID}
          // iOS adds its insets around the content, so content grown to the whole view would scroll
          // by them under a native header.
          contentContainerClassName={cn(hasNativeHeader ? "" : "grow", contentClasses) || ""}
          contentContainerStyle={contentStyle}
          contentInset={toastInset}
          onScroll={readsScroll ? onScroll : undefined}
          onContentSizeChange={
            hasScrollFade || ownScroll?.onContentSizeChange !== undefined
              ? onContentSizeChange
              : undefined
          }
          onLayout={
            hasScrollFade
              ? (event: LayoutChangeEvent) => {
                  viewportHeight.set(event.nativeEvent.layout.height);
                }
              : undefined
          }
          // Without a native header the insets above are the scaffold's; iOS adding its own would
          // count the top one twice. Under one, only iOS's collapse a large title.
          contentInsetAdjustmentBehavior={insetAdjustment}
          keyboardDismissMode="interactive"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <KeyboardSqueezeContext value={squeeze}>{children}</KeyboardSqueezeContext>
        </StyledKeyboardAwareScrollView>
      ) : scrolls === "child" ? (
        // The child is the scroll view, so everything for it goes through `useScreenScroll`.
        <ScreenScrollContext value={childScroll}>{children}</ScreenScrollContext>
      ) : (
        <Animated.View
          ref={contentRef}
          className={cn("flex-1", contentClasses, className) || ""}
          style={[contentStyle, footerRoom, liftStyle]}
          testID={testID}>
          {children}
        </Animated.View>
      )}

      {/* A sheet's width, for its side insets; after the content, which must stand first. */}
      {onScreenLayout === undefined ? null : (
        <View
          ref={sheetEnd.view}
          className="absolute inset-0"
          pointerEvents="none"
          onLayout={(event: LayoutChangeEvent) => {
            onScreenLayout(event);
            onSheetLayout();
          }}
        />
      )}

      {/* Over the content, and `box-none` so a drag between the chrome's nodes still scrolls. */}
      {isHeaderFloating ? (
        <View
          className={cn("absolute inset-x-0 top-0", headerInset) || ""}
          style={sideMargin}
          onLayout={onHeaderLayout}
          pointerEvents="box-none">
          <HeaderScrollContext value={headerScroll}>{header}</HeaderScrollContext>
        </View>
      ) : null}

      {hasFooter && padding === "sheet" ? (
        <SheetFooter {...footerProps} screenClassName={className} />
      ) : null}
      {hasFooter && padding !== "sheet" ? <ScreenFooter {...footerProps} /> : null}

      {fab ? (
        <View
          {...fabAnchor}
          className={cn("absolute inset-x-4 items-end", FAB_INSET[padding]) || ""}
          style={sideMargin}
          pointerEvents="box-none">
          {fab}
        </View>
      ) : null}
    </ScreenAroundContext>
  );

  return isSheet ? <SheetEndContext value={sheetEnd}>{slots}</SheetEndContext> : slots;
}
