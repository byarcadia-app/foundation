import type { ReactNode, RefObject } from "react";
import type { View } from "react-native";
import type { SharedValue } from "react-native-reanimated";

/** The shape of a screen, which picks its insets: the README's ScreenLayout section has the table. */
export type ScreenPadding = "tabbed" | "standalone" | "pager" | "step";

/**
 * `flow` is a row above the content, which starts below it. `floating` lies over the content, which
 * reserves the header's measured height instead and runs under the chrome as it scrolls.
 */
type ScreenHeaderMode = "flow" | "floating";

export type ScreenLayoutProps = {
  children: ReactNode;
  /** Required: a default sized for one shape is wrong on every other, in silence. */
  padding: ScreenPadding;
  /**
   * `false` for a screen that must not move, such as a pager or a centred empty state. `"child"`
   * where the content is itself a scroll view and carries `screenContentClasses(padding)`.
   */
  scrolls?: boolean | "child";
  /** Pinned above the content and outside the scroll area: a progress bar, a back header. */
  header?: ReactNode;
  /** `flow` by default; `floating` only where the content passes under the chrome. */
  headerMode?: ScreenHeaderMode;
  /** Takes the content's vertical scroll offset, for a header that reacts to it. */
  scrollOffset?: SharedValue<number>;
  /** The block holding a field and what belongs to it, kept whole above the lifted footer. */
  keyboardBlock?: RefObject<View | null>;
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
