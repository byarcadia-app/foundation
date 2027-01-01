import { useImperativeHandle, useState } from "react";
import type { ReactElement, ReactNode, Ref } from "react";
import type { ViewStyle } from "react-native";

import { resetAfterEachTest } from "./stand-in-reset.ts";

type SettingEvent = "reduceMotionChanged" | "reduceTransparencyChanged";

type Listener = (isEnabled: boolean) => void;

const isEnabled: Record<SettingEvent, boolean> = {
  reduceMotionChanged: false,
  reduceTransparencyChanged: false,
};

const listeners: Record<SettingEvent, Set<Listener>> = {
  reduceMotionChanged: new Set(),
  reduceTransparencyChanged: new Set(),
};

/** The slice of react-native's `AccessibilityInfo` that the accessibility hooks call, as iOS answers it. */
export const AccessibilityInfo = {
  isReduceMotionEnabled: (): Promise<boolean> => Promise.resolve(isEnabled.reduceMotionChanged),
  isReduceTransparencyEnabled: (): Promise<boolean> =>
    Promise.resolve(isEnabled.reduceTransparencyChanged),
  addEventListener: (event: SettingEvent, listener: Listener): { remove: () => void } => {
    listeners[event].add(listener);
    return {
      remove: () => {
        listeners[event].delete(listener);
      },
    };
  },
};

/** What iOS does when the person flips a setting: the next read answers it, and every listener hears it. */
export function setSystemSetting(event: SettingEvent, next: boolean): void {
  isEnabled[event] = next;
  for (const listener of listeners[event]) {
    listener(next);
  }
}

/** How many listeners the setting has: none once every hook that reads it has unmounted. */
export function listenerCount(event: SettingEvent): number {
  return listeners[event].size;
}

export type AlertButton = { text?: string; onPress?: () => void; style?: "cancel" | "destructive" };

/** One `Alert.alert` call: what the person reads and the buttons they can press. */
export type ShownAlert = { title: string; message?: string | undefined; buttons: AlertButton[] };

/** Every alert shown in this test, in order. */
export const shownAlerts: ShownAlert[] = [];

/** The slice of react-native's `Alert` that the Package calls. */
export const Alert = {
  alert: (title: string, message?: string, buttons: AlertButton[] = []): void => {
    shownAlerts.push({ title, message, buttons });
  },
};

/** A view's frame, in points, as `onLayout` and `measureInWindow` answer it. */
export type Rect = { x: number; y: number; width: number; height: number };

/** The event `onLayout` gets, without the synthetic event's fields no caller reads. */
export type LayoutEvent = {
  nativeEvent: { layout: Rect };
  /** The host instance the event comes from, one per mounted view. */
  target: unknown;
};

/** An `onLayout` checked both ways, so a handler typed with React Native's `LayoutChangeEvent` fits. */
type OnLayout = { bivarianceHack(event: LayoutEvent): void }["bivarianceHack"];

type StyleInput = ViewStyle | StyleInput[] | false | null | undefined;

/** A host view as the platform keeps it: the `onLayout` it fires and the style it draws. */
type Host = { onLayout?: ((event: LayoutEvent) => void) | undefined; style: ViewStyle };

const hosts = new WeakMap<Element, Host>();
const windowRects = new WeakMap<Element, Rect>();

/** An iPhone 16's window. */
export const WINDOW = { width: 393, height: 852 } as const;

/** React Native's `StyleSheet.flatten`: later entries win, falsy ones drop out. */
function flatten(style: StyleInput): ViewStyle {
  if (Array.isArray(style)) {
    const flat: ViewStyle = {};
    for (const entry of style) {
      Object.assign(flat, flatten(entry));
    }
    return flat;
  }
  return style ? { ...style } : {};
}

/** Ties the `div` that draws a host view to the `onLayout` it fires and the style it draws. */
export function hostRef(
  onLayout: Host["onLayout"],
  style: StyleInput,
): (element: Element | null) => void {
  return (element) => {
    if (element !== null) {
      hosts.set(element, { onLayout, style: flatten(style) });
    }
  };
}

// React Native calls `measureInWindow` back with `(x, y, width, height)`.
// oxlint-disable-next-line max-params
type WindowCallback = (x: number, y: number, width: number, height: number) => void;

type HostElement = HostReads & {
  /** The `ref` of the `div` that draws the host view. */
  attach: (element: Element | null) => void;
  /** What a ref of the view answers: one object for as long as the view is mounted. */
  reads: HostReads;
};

type HostReads = {
  /** Answers on a later task with the frame the view has by then; a view never placed throws. */
  measureInWindow: (callback: WindowCallback) => void;
  /** The frame now, as Reanimated's `measure` reads it on the UI thread; a view never placed has none. */
  windowRect: () => Rect | undefined;
  /** The view as React Native's DOM reads it; `undefined` before it mounts. */
  node: () => HostNode | undefined;
};

/** The timer of each `measureInWindow` call that waits for its answer. */
const pendingMeasures = new Set<ReturnType<typeof setTimeout>>();

const hasPendingMeasures = (): boolean => pendingMeasures.size > 0;

/**
 * Lets every `measureInWindow` asked so far answer, and those their answers ask in turn. Await it
 * where a device would have answered by the time the test looks.
 */
export async function settleMeasures(): Promise<void> {
  while (hasPendingMeasures()) {
    await new Promise<void>((resolve) => {
      setTimeout(resolve, 0);
    });
  }
}

/** The slice of a `ReactNativeElement` the Package reads: its frame, its text and its views. */
type HostNode = {
  readonly tagName: string;
  readonly parentElement: HostNode | null;
  readonly children: HostNode[];
  readonly textContent: string;
  getBoundingClientRect: () => DomRect;
};

/** A frame as the DOM reads answer it, with its edges. */
type DomRect = Rect & { top: number; bottom: number };

const domRectOf = (rect: Rect): DomRect => ({ ...rect, top: rect.y, bottom: rect.y + rect.height });

/** The DOM reads a host view's ref answers; a view never placed in the window has a flat frame. */
const hostNode = (element: Element): HostNode => ({
  // A test names a native view that is none of React Native's by `data-native-tag`.
  tagName: element.getAttribute("data-native-tag") ?? "RN:View",
  get parentElement() {
    return element.parentElement === null ? null : hostNode(element.parentElement);
  },
  get children() {
    return [...element.children].map(hostNode);
  },
  get textContent() {
    return element.textContent;
  },
  getBoundingClientRect: () => {
    const { y, ...rect } = windowRects.get(element) ?? frameOf({ width: 0 });
    return domRectOf({ ...rect, y: y + shiftOf(element) });
  },
});

/** How far the view and those around it are shifted down by a `translateY` of their own. */
function shiftOf(element: Element | null): number {
  if (element === null) {
    return 0;
  }
  const { transform } = styleOf(element);
  const moves = Array.isArray(transform) ? transform : [];
  const own = moves.map((move) => ("translateY" in move ? Number(move.translateY) : 0));
  return own.reduce((sum, move) => sum + move, 0) + shiftOf(element.parentElement);
}

type HostSlot = { elementRef: { current: Element | null }; reads: HostReads };

/** A host view that no element draws yet. */
const createHostSlot = (): HostSlot => {
  const elementRef = { current: null };
  return { elementRef, reads: hostReads(elementRef) };
};

/** What the host view drawn as the current `element` answers. */
const hostReads = (element: { readonly current: Element | null }): HostReads => ({
  // Native answers over the bridge, so the frame is read when the answer comes, not at the call.
  measureInWindow: (callback) => {
    const timer = setTimeout(() => {
      pendingMeasures.delete(timer);
      const rect = element.current === null ? undefined : windowRects.get(element.current);
      if (rect === undefined) {
        throw new Error("measureInWindow on a view the test never placed in the window");
      }
      callback(rect.x, rect.y, rect.width, rect.height);
    }, 0);
    pendingMeasures.add(timer);
  },
  windowRect: () => (element.current === null ? undefined : windowRects.get(element.current)),
  node: () => (element.current === null ? undefined : hostNode(element.current)),
});

/** The `div` a host view draws into, tied to its `onLayout` and style, measurable in the window. */
export function useHostElement(onLayout: Host["onLayout"], style: StyleInput): HostElement {
  const [{ elementRef, reads }] = useState(createHostSlot);
  const host = hostRef(onLayout, style);
  return {
    ...reads,
    reads,
    attach: (node) => {
      // React takes the `div` from its ref for a moment of each render; a native view stays.
      if (node !== null) {
        elementRef.current = node;
      }
      host(node);
    },
  };
}

/** A frame at the window's top left, as wide as the window and flat, but for what `rect` gives. */
const frameOf = (rect: Partial<Rect>): Rect => ({
  x: 0,
  y: 0,
  width: WINDOW.width,
  height: 0,
  ...rect,
});

/** Where the view drawn as `element` sits in the window from now on. */
export function placeInWindow(element: Element, rect: Partial<Rect>): void {
  windowRects.set(element, frameOf(rect));
}

/** What iOS does once it lays a view out: the view's `onLayout` hears its frame. */
export function fireLayout(element: Element, layout: Partial<Rect>): void {
  const onLayout = hosts.get(element)?.onLayout;
  if (onLayout === undefined) {
    throw new Error("fireLayout on a view that takes no onLayout");
  }
  onLayout({ nativeEvent: { layout: frameOf(layout) }, target: element });
}

/** The style the host view drawn as `element` received, flattened. */
export function styleOf(element: Element): ViewStyle {
  return hosts.get(element)?.style ?? {};
}

type ViewProps = {
  children?: ReactNode;
  className?: string;
  pointerEvents?: string;
  testID?: string;
  style?: StyleInput;
  onLayout?: OnLayout;
  /** iOS's: VoiceOver skips the view and everything in it. */
  accessibilityElementsHidden?: boolean;
  accessible?: boolean;
  accessibilityRole?: "image";
  accessibilityLabel?: string;
  /** Takes any ref: a keyboard block's `RefObject<ViewInstance>` gets `measureInWindow`, the one call the Package makes. */
  ref?: Ref<unknown>;
};

let fontScale = 1;

/** What the person's Dynamic Type size reads as: `1` at the default size, 1.5 and up at the AX sizes. */
export function setFontScale(next: number): void {
  fontScale = next;
}

export function useWindowDimensions(): { width: number; height: number; fontScale: number } {
  return { ...WINDOW, fontScale };
}

let answersDomReads = true;

/** A `View` ref as React Native's Jest preset hands it: its native methods alone. */
export function dropDomReads(): void {
  answersDomReads = false;
}

/** A host view, drawn as a `div` that keeps its class and `testID`. */
export function View({
  children,
  className,
  pointerEvents,
  testID,
  style,
  onLayout,
  accessibilityElementsHidden,
  accessibilityRole,
  accessibilityLabel,
  ref,
}: ViewProps): ReactElement {
  const host = useHostElement(onLayout, style);
  const { reads } = host;
  // As in React Native, a render hands an unchanged ref nothing anew.
  useImperativeHandle(ref, () => {
    const { measureInWindow, windowRect, node } = reads;
    const native = { measureInWindow, windowRect };
    if (!answersDomReads) {
      return native;
    }
    return {
      ...native,
      tagName: "RN:View",
      get parentElement() {
        return node()?.parentElement ?? null;
      },
      get children() {
        return node()?.children ?? [];
      },
      get textContent() {
        return node()?.textContent ?? "";
      },
      getBoundingClientRect: () =>
        node()?.getBoundingClientRect() ?? domRectOf(frameOf({ width: 0 })),
    };
  }, [reads]);
  return (
    <div
      ref={(node) => {
        host.attach(node);
      }}
      className={className}
      aria-hidden={accessibilityElementsHidden}
      aria-label={accessibilityLabel}
      role={accessibilityRole === "image" ? "img" : undefined}
      data-pointer-events={pointerEvents}
      data-testid={testID}>
      {children}
    </div>
  );
}

type PressableProps = Omit<ViewProps, "ref" | "accessibilityRole"> & {
  disabled?: boolean;
  onPress?: () => void;
  accessibilityRole?: "button";
  accessibilityLabel?: string;
  accessibilityState?: { disabled?: boolean };
  hitSlop?: number;
};

/** A `Pressable` as iOS runs it: a disabled one takes no press, and its label names the button. */
export function Pressable({
  children,
  className,
  disabled = false,
  onPress,
  accessibilityLabel,
  hitSlop,
  testID,
}: PressableProps): ReactElement {
  return (
    <button
      type="button"
      className={className}
      aria-label={accessibilityLabel}
      data-hit-slop={hitSlop}
      aria-disabled={disabled}
      data-testid={testID}
      onClick={() => {
        if (!disabled) {
          onPress?.();
        }
      }}>
      {children}
    </button>
  );
}

/** A `Text`, drawn as a `span` that keeps its class, line limit, header role, font scale cap and selectability. */
export function Text({
  children,
  className,
  numberOfLines,
  accessibilityRole,
  accessibilityElementsHidden,
  maxFontSizeMultiplier,
  dynamicTypeRamp,
  selectable,
  onLayout,
}: {
  children?: ReactNode;
  className?: string;
  numberOfLines?: number;
  selectable?: boolean;
  accessibilityRole?: "header";
  accessibilityElementsHidden?: boolean;
  maxFontSizeMultiplier?: number;
  /** The iOS text style whose growth with Dynamic Type the text takes. */
  dynamicTypeRamp?: string;
  onLayout?: OnLayout;
}): ReactElement {
  const host = useHostElement(onLayout, undefined);
  return (
    <span
      ref={(node) => {
        host.attach(node);
      }}
      role={accessibilityRole === "header" ? "heading" : undefined}
      aria-hidden={accessibilityElementsHidden}
      className={className}
      data-number-of-lines={numberOfLines}
      data-max-font-size-multiplier={maxFontSizeMultiplier}
      data-dynamic-type-ramp={dynamicTypeRamp}
      data-selectable={selectable}>
      {children}
    </span>
  );
}

/** React Native's own `ScrollView`, drawn as a `div` that keeps its classes and its iOS scroll props. */
export function ScrollView({
  children,
  className,
  contentContainerClassName,
  contentContainerStyle,
  contentInsetAdjustmentBehavior,
  alwaysBounceVertical,
  keyboardShouldPersistTaps,
  contentInset,
}: {
  children?: ReactNode;
  className?: string;
  contentContainerClassName?: string;
  contentContainerStyle?: StyleInput;
  contentInsetAdjustmentBehavior?: string;
  alwaysBounceVertical?: boolean;
  keyboardShouldPersistTaps?: string;
  contentInset?: { bottom?: number } | undefined;
}): ReactElement {
  const content = useHostElement(undefined, contentContainerStyle);
  return (
    <div
      className={className}
      data-testid="native-scroll-view"
      data-native-tag="RN:RCTScrollView"
      data-inset-bottom={contentInset?.bottom}
      data-content-inset-adjustment={contentInsetAdjustmentBehavior}
      data-always-bounce-vertical={alwaysBounceVertical}
      data-keyboard-should-persist-taps={keyboardShouldPersistTaps}>
      <div
        ref={(node) => {
          content.attach(node);
        }}
        className={contentContainerClassName}>
        {children}
      </div>
    </div>
  );
}

/** Every URL `Linking.openURL` was asked to open in this test, in order. */
export const openedUrls: string[] = [];

let canOpenUrls = true;

/** Whether iOS opens the next URLs, or rejects them as it does a `mailto:` with no mail account. */
export function setCanOpenUrls(next: boolean): void {
  canOpenUrls = next;
}

/** How many times `Linking.openSettings` was called in this test. */
export let openedSettings = 0;

let settingsFailure: Error | undefined;

/** `Linking.openSettings` rejects the next calls with `failure`, or opens the page again with `undefined`. */
export function setSettingsFailure(failure: Error | undefined): void {
  settingsFailure = failure;
}

/** The slice of react-native's `Linking` that the Package calls. */
export const Linking = {
  openSettings: (): Promise<void> => {
    openedSettings += 1;
    return settingsFailure === undefined ? Promise.resolve() : Promise.reject(settingsFailure);
  },
  openURL: (url: string): Promise<void> => {
    openedUrls.push(url);
    return canOpenUrls
      ? Promise.resolve()
      : Promise.reject(new Error(`Unable to open URL: ${url}`));
  },
};

export type SharedContent = { message: string; url?: string };

/** Every share the share sheet was asked for in this test, in order. */
export const shared: SharedContent[] = [];

let shareFailure: Error | undefined;

/** The share sheet rejects the next shares with `failure`, or opens them again with `undefined`. */
export function setShareFailure(failure: Error | undefined): void {
  shareFailure = failure;
}

/** The slice of react-native's `Share` that the Package calls. */
export const Share = {
  share: (content: SharedContent): Promise<{ action: string }> => {
    shared.push(content);
    return shareFailure === undefined
      ? Promise.resolve({ action: "sharedAction" })
      : Promise.reject(shareFailure);
  },
};

// Listeners go as their hooks unmount.
resetAfterEachTest(() => {
  // A measure nobody awaited would answer a view the next test never placed.
  for (const timer of pendingMeasures) {
    clearTimeout(timer);
  }
  pendingMeasures.clear();
  isEnabled.reduceMotionChanged = false;
  isEnabled.reduceTransparencyChanged = false;
  shownAlerts.length = 0;
  fontScale = 1;
  answersDomReads = true;
  openedUrls.length = 0;
  canOpenUrls = true;
  openedSettings = 0;
  settingsFailure = undefined;
  shared.length = 0;
  shareFailure = undefined;
});
