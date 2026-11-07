import type { ReactElement, ReactNode, Ref } from "react";
import type { KeyboardEventData } from "react-native-keyboard-controller";

import { makeMutable } from "./reanimated.ts";

export type RenderedScrollView = {
  className?: string;
  contentContainerClassName?: string;
  contentContainerStyle?: { paddingTop?: number };
  bottomOffset?: number;
};

/** The props of every `KeyboardAwareScrollView` rendered, in order. */
export const renderedScrollViews: RenderedScrollView[] = [];

type ScrollViewProps = RenderedScrollView & { children?: ReactNode; ref?: Ref<unknown> };

/** A scroll view drawn as two `div`s: the view, and its content container with that one's classes. */
export function KeyboardAwareScrollView({
  children,
  className,
  contentContainerClassName,
  contentContainerStyle,
  bottomOffset,
}: ScrollViewProps): ReactElement {
  renderedScrollViews.push({
    className,
    contentContainerClassName,
    contentContainerStyle,
    bottomOffset,
  });
  return (
    <div data-testid="scroll-view" className={className}>
      <div className={contentContainerClassName}>{children}</div>
    </div>
  );
}

export type RenderedStickyView = { className?: string; offset?: { opened?: number } };

/** The props of every `KeyboardStickyView` rendered, in order. */
export const renderedStickyViews: RenderedStickyView[] = [];

type StickyViewProps = RenderedStickyView & { children?: ReactNode };

export function KeyboardStickyView({ children, ...props }: StickyViewProps): ReactElement {
  renderedStickyViews.push(props);
  return <div className={props.className}>{children}</div>;
}

/** The keyboard stays down: no test types into a field. */
export function useReanimatedKeyboardAnimation() {
  return { progress: makeMutable(0), height: makeMutable(0) };
}

export function useReanimatedFocusedInput() {
  return { input: makeMutable(null), update: () => Promise.resolve() };
}

export const KeyboardEvents = {
  addListener: (_event: string, _listener: (event: KeyboardEventData) => void) => ({
    remove: () => {},
  }),
};
