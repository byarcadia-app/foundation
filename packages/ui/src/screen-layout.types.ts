import type { ReactNode, RefObject } from "react";
import type { ViewInstance } from "react-native";
import type { SharedValue } from "react-native-reanimated";

/** The shape of a screen, which picks its insets: the README's ScreenLayout section has the table. */
export type ScreenPadding = "tabbed" | "standalone" | "pager" | "step";

/**
 * `flow` is a row above the content, which starts below it. `floating` lies over the content, which
 * reserves the header's measured height instead and runs under the chrome as it scrolls.
 */
type ScreenHeaderMode = "flow" | "floating";

/**
 * A floating header only where the scaffold renders the scroll view: under `"child"` it cannot
 * reserve the header's height inside the child's, so the content would never pass under it.
 */
type ScreenScrolling =
  | {
      /** `false` for a screen that must not move, such as a pager or a centred empty state. */
      scrolls?: boolean;
      /** `flow` by default; `floating` only where the content passes under the chrome. */
      headerMode?: ScreenHeaderMode;
    }
  | {
      /** The content is itself a scroll view and carries `screenContentClasses`. */
      scrolls: "child";
      headerMode?: "flow";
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
  className?: string;
  contentContainerClassName?: string;
  /** Merged over the footer's gutter, never its inset: `*-safe-*` classes do not merge. */
  footerClassName?: string;
  testID?: string;
};
