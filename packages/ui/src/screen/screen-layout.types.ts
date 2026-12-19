import type { ReactNode, RefObject } from "react";
import type { ViewInstance } from "react-native";
import type { SharedValue } from "react-native-reanimated";

/** The shape of a screen, which picks its insets: the README's ScreenLayout section has the table. */
export type ScreenPadding = "tabbed" | "standalone" | "pager" | "step" | "sheet";

/**
 * `flow` is a row above the content, which starts below it. `floating` lies over the content, which
 * reserves the header's measured height instead and runs under the chrome as it scrolls.
 */
type ScreenHeaderMode = "flow" | "floating";

/** The scaffold's own scroll view, for a screen that opens scrolled to a point. */
export type ScreenScrollRef = {
  /** Lands the content's point `y` under a floating header, or at the top under a flow one. */
  scrollTo: (target: { y: number; animated?: boolean }) => void;
};

type ScreenScrolling =
  | {
      /** The scaffold renders the scroll view: the default. */
      scrolls?: true;
      /** `flow` by default; `floating` where the content passes under the chrome. */
      headerMode?: ScreenHeaderMode;
      /** Takes the scaffold's scroll view, once it mounts. */
      scrollRef?: RefObject<ScreenScrollRef | null>;
      /** The content's size on each change, such as the moment the point to scroll to exists. */
      onContentSizeChange?: (width: number, height: number) => void;
    }
  | {
      /** For a screen that must not move, such as a pager or a centred empty state. */
      scrolls: false;
      headerMode?: ScreenHeaderMode;
    }
  | {
      /** The content is itself a scroll view, which spreads `useScreenScroll`. */
      scrolls: "child";
      headerMode?: ScreenHeaderMode;
    };

export type ScreenLayoutProps = ScreenScrolling & {
  children: ReactNode;
  /** Required: a default sized for one shape is wrong on every other, in silence. */
  padding: ScreenPadding;
  /** Pinned above the content and outside the scroll area: a progress bar, a back header. */
  header?: ReactNode;
  /** Takes the content's vertical scroll offset, for a header that reacts to it. */
  scrollOffset?: SharedValue<number>;
  /** The block holding a field and what belongs to it, kept whole above the lifted footer. */
  keyboardBlock?: RefObject<ViewInstance | null>;
  /** Pinned below the content, outside the scroll area, riding the keyboard: a CTA. */
  footer?: ReactNode;
  /** Floating chrome at the bottom right, above every other slot. */
  fab?: ReactNode;
  /** A layer behind the content, which scrolls over it: the app's glow or scene. */
  background?: ReactNode;
  /** On the scroll view, or on the content where the screen does not scroll. */
  className?: string;
  contentContainerClassName?: string;
  /** Merged over the footer's gutter, never its inset: `*-safe-*` classes do not merge. */
  footerClassName?: string;
  /** On the scroll view, or on the content where the screen does not scroll. */
  testID?: string;
};
