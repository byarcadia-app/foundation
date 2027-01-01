import type {
  ButtonRootProps,
  HeroUINativeConfig,
  PressableFeedbackProps,
  SwitchProps,
  SwitchThumbProps,
  ThemeColor,
} from "heroui-native";
import { createContext, useContext, useSyncExternalStore } from "react";
import type { ReactElement, ReactNode } from "react";
import { twMerge } from "tailwind-merge";

import { placeInWindow, View, WINDOW } from "./react-native.tsx";
import { deviceInsets, SafeAreaInsetsContext } from "./safe-area-context.ts";
import { resetAfterEachTest } from "./stand-in-reset.ts";

export type RenderedButton = {
  /** HeroUI's own type: the stand-in keeps what it is given, and HeroUI reads it. */
  animation?: ButtonRootProps["animation"];
  feedbackVariant?: ButtonRootProps["feedbackVariant"];
  variant?: string;
  isIconOnly?: boolean;
  size?: string;
  hitSlop?: number;
  isDisabled?: boolean;
  className?: string;
  accessibilityLabel?: string;
  testID?: string;
};

type PressSteps = { onPressIn?: () => void; onPressOut?: () => void };

type ButtonProps = RenderedButton & PressSteps & { children?: ReactNode; onPress?: () => void };

/** The props of every HeroUI `Button` rendered, in order. */
export const renderedButtons: RenderedButton[] = [];

/** HeroUI's `Button` as the app sees it: a disabled one takes no press, and its label names it. */
function ButtonRoot({
  children,
  onPress,
  onPressIn,
  onPressOut,
  ...props
}: ButtonProps): ReactElement {
  renderedButtons.push(props);
  return (
    <button
      type="button"
      className={props.className}
      aria-label={props.accessibilityLabel}
      aria-disabled={props.isDisabled}
      data-testid={props.testID}
      data-heroui-variant={props.variant}
      onPointerDown={onPressIn}
      onPointerUp={onPressOut}
      onClick={() => {
        if (props.isDisabled !== true) {
          onPress?.();
        }
      }}>
      {children}
    </button>
  );
}

/** The value `useThemeColor` answers for a token; real HeroUI reads it from Uniwind's variables. */
export function themeValue(color: ThemeColor): string {
  return `theme(${color})`;
}

/** HeroUI's `Button.Label`: the text that names the button. */
function ButtonLabel({
  children,
  className,
}: {
  children?: ReactNode;
  className?: string;
}): ReactElement {
  return <span className={className}>{children}</span>;
}

export const Button: typeof ButtonRoot & { Label: typeof ButtonLabel } = Object.assign(ButtonRoot, {
  Label: ButtonLabel,
});

export function useThemeColor(color: ThemeColor): string {
  return themeValue(color);
}

/** HeroUI's `cn` without its two class groups of its own: the classes, merged by tailwind-merge. */
export function cn(...classes: (string | false | null | undefined)[]): string {
  return twMerge(classes.filter(Boolean).join(" "));
}

/** HeroUI's `colorKit` over colours a test writes as a name, or as `name/alpha`. */
export const colorKit = {
  getAlpha: (color: string): number => Number(color.split("/")[1] ?? 1),
  setAlpha: (color: string, alpha: number): { hex: () => string } => ({
    hex: () => (alpha === 1 ? nameOf(color) : `${nameOf(color)}/${alpha}`),
  }),
};

const nameOf = (color: string): string => color.replace(/\/.*/u, "");

export type RenderedPressableFeedback = { animation?: PressableFeedbackProps["animation"] };

/** The props of every HeroUI `PressableFeedback` rendered, in order. */
export const renderedPressableFeedbacks: RenderedPressableFeedback[] = [];

type PressableFeedbackStandInProps = RenderedPressableFeedback &
  PressSteps & {
    children?: ReactNode;
    className?: string;
    onPress?: () => void;
    accessibilityRole?: "button";
    accessibilityLabel?: string;
    testID?: string;
  };

/** HeroUI's `PressableFeedback`: a button that keeps its press animation and its label. */
export function PressableFeedback({
  children,
  className,
  onPress,
  onPressIn,
  onPressOut,
  accessibilityLabel,
  testID,
  ...props
}: PressableFeedbackStandInProps): ReactElement {
  renderedPressableFeedbacks.push(
    props.animation === undefined ? {} : { animation: props.animation },
  );
  return (
    <button
      type="button"
      className={className}
      aria-label={accessibilityLabel}
      data-testid={testID}
      onPointerDown={onPressIn}
      onPointerUp={onPressOut}
      onClick={onPress}>
      {children}
    </button>
  );
}

type TypographyProps = {
  children?: ReactNode;
  type?: string;
  color?: string;
  weight?: string;
  numberOfLines?: number;
  maxFontSizeMultiplier?: number;
  accessibilityRole?: "header";
  accessibilityLabel?: string;
  testID?: string;
};

/**
 * HeroUI's `Typography`, drawn as a `span` that keeps its type, colour, weight, line limit, font
 * scale cap, label and header role.
 */
export function Typography({
  children,
  type,
  color,
  weight,
  numberOfLines,
  maxFontSizeMultiplier,
  accessibilityRole,
  accessibilityLabel,
  testID,
}: TypographyProps): ReactElement {
  return (
    <span
      role={accessibilityRole === "header" ? "heading" : undefined}
      aria-label={accessibilityLabel}
      data-testid={testID}
      data-type={type}
      data-color={color}
      data-weight={weight}
      data-number-of-lines={numberOfLines}
      data-max-font-size-multiplier={maxFontSizeMultiplier}>
      {children}
    </span>
  );
}

type ListGroupItemProps = {
  children?: ReactNode;
  className?: string;
  onPress?: () => void;
  accessibilityRole?: "button" | "link" | "switch" | "text";
  accessibilityLabel?: string;
  accessibilityHint?: string;
  accessibilityState?: { checked?: boolean };
  disabled?: boolean;
  testID?: string;
};

/**
 * HeroUI's `ListGroup.Item`: a pressable row that keeps its role, label, hint, checked state and
 * `testID`. A disabled one takes no press and says so, as React Native's `Pressable` does.
 */
function ListGroupItem({
  children,
  className,
  onPress,
  accessibilityRole,
  accessibilityLabel,
  accessibilityHint,
  accessibilityState,
  disabled,
  testID,
}: ListGroupItemProps): ReactElement {
  return (
    <div
      role={accessibilityRole}
      data-testid={testID}
      className={className}
      aria-label={accessibilityLabel}
      aria-description={accessibilityHint}
      aria-checked={accessibilityState?.checked}
      aria-disabled={disabled}
      tabIndex={0}
      onClick={() => {
        if (disabled !== true) {
          onPress?.();
        }
      }}>
      {children}
    </div>
  );
}

/** HeroUI's `ListGroup.ItemPrefix`. */
function ListGroupItemPrefix({ children }: { children?: ReactNode }): ReactElement {
  return <div data-slot="prefix">{children}</div>;
}

/** HeroUI's `ListGroup.ItemSuffix`, which draws its own chevron when it has no children. */
function ListGroupItemSuffix({ children }: { children?: ReactNode }): ReactElement {
  return <div data-slot="suffix">{children ?? <span data-slot="chevron" />}</div>;
}

/** HeroUI's `ListGroup`: a card of rows. */
function ListGroupRoot({
  children,
  className,
}: {
  children?: ReactNode;
  className?: string;
}): ReactElement {
  return <ul className={className}>{children}</ul>;
}

export const ListGroup: typeof ListGroupRoot & {
  Item: typeof ListGroupItem;
  ItemPrefix: typeof ListGroupItemPrefix;
  ItemSuffix: typeof ListGroupItemSuffix;
} = Object.assign(ListGroupRoot, {
  Item: ListGroupItem,
  ItemPrefix: ListGroupItemPrefix,
  ItemSuffix: ListGroupItemSuffix,
});

/** HeroUI's `Alert`: a card with the `alert` role, which keeps its status and classes. */
function AlertRoot({
  children,
  className,
  status,
}: {
  children?: ReactNode;
  className?: string;
  status?: string;
}): ReactElement {
  return (
    <div role="alert" data-status={status} className={className}>
      {children}
    </div>
  );
}

/** HeroUI's `Alert.Indicator`, `Alert.Content` and `Alert.Title`. */
function AlertIndicator(): ReactElement {
  return <span data-slot="indicator" />;
}

function AlertContent({ children }: { children?: ReactNode }): ReactElement {
  return <div>{children}</div>;
}

function AlertTitle({ children }: { children?: ReactNode }): ReactElement {
  return <span>{children}</span>;
}

export const Alert: typeof AlertRoot & {
  Indicator: typeof AlertIndicator;
  Content: typeof AlertContent;
  Title: typeof AlertTitle;
} = Object.assign(AlertRoot, {
  Indicator: AlertIndicator,
  Content: AlertContent,
  Title: AlertTitle,
});

/** HeroUI's `Separator`: the hairline between two rows. */
export function Separator({ className }: { className?: string }): ReactElement {
  return <hr className={className} />;
}

type SwitchStandInProps = {
  isSelected?: boolean;
  onSelectedChange?: (isSelected: boolean) => void;
  accessible?: boolean;
  className?: string;
  children?: ReactNode;
  /** HeroUI's own type: the stand-in reads the colours it names, as HeroUI does. */
  animation?: SwitchAnimation;
};

/** Whether the switch is on, as HeroUI hands it to the thumb. */
const SwitchSelectionContext = createContext(false);

/** The object form of an `animation`, the one the Package passes. */
type SwitchAnimation = Extract<SwitchProps["animation"], object>;
type ThumbAnimation = Extract<SwitchThumbProps["animation"], object>;

/** The colour an `animation` draws, off first and on second, or HeroUI's own without one. */
function drawnColor(
  animation: SwitchAnimation | ThumbAnimation | undefined,
  isSelected: boolean,
  own: [string, string],
): string {
  return (animation?.backgroundColor?.value ?? own)[isSelected ? 1 : 0];
}

/**
 * HeroUI's `Switch`: it shows its state, takes a tap of its own, and hides from VoiceOver on
 * `accessible={false}`. `data-color` is the track it draws, and `data-animation` what it was given.
 */
function SwitchRoot({
  isSelected = false,
  onSelectedChange,
  accessible,
  className,
  animation,
  children,
}: SwitchStandInProps): ReactElement {
  return (
    <span
      data-testid="switch"
      className={className}
      data-selected={isSelected}
      data-color={drawnColor(animation, isSelected, [themeValue("default"), themeValue("accent")])}
      data-animation={JSON.stringify(animation)}
      aria-hidden={accessible === false}
      onClick={(event) => {
        // A touch goes to the innermost pressable alone, as React Native hands it.
        event.stopPropagation();
        onSelectedChange?.(!isSelected);
      }}>
      <SwitchSelectionContext value={isSelected}>{children}</SwitchSelectionContext>
    </span>
  );
}

/** HeroUI's `Switch.Thumb`, which keeps the classes it is given and draws its colour as the root does. */
function SwitchThumb({
  className,
  animation,
}: {
  className?: string;
  animation?: ThumbAnimation;
}): ReactElement {
  const isSelected = useContext(SwitchSelectionContext);
  return (
    <span
      data-testid="switch-thumb"
      className={className}
      data-color={drawnColor(animation, isSelected, ["white", themeValue("accent-foreground")])}
      data-animation={JSON.stringify(animation)}
    />
  );
}

export const Switch = Object.assign(SwitchRoot, { Thumb: SwitchThumb });

/** The `config` of every `HeroUINativeProvider` rendered, in order. */
export const renderedProviderConfigs: HeroUINativeConfig[] = [];

/** A toast that is up: where HeroUI puts it and how tall it is. */
export type ShownToast = { placement: "top" | "bottom"; height: number };

let shownToasts: readonly ShownToast[] = [];
const toastListeners = new Set<() => void>();

/** The toasts that are up from now on, as `toast.show` and `toast.hide` leave them. */
export function setToasts(...toasts: ShownToast[]): void {
  shownToasts = toasts;
  for (const listener of toastListeners) {
    listener();
  }
}

const subscribeToToasts = (listener: () => void) => {
  toastListeners.add(listener);
  return () => {
    toastListeners.delete(listener);
  };
};

/**
 * The window HeroUI draws its toasts in, over the app: padded by the insets, with every toast in one
 * view inside `contentWrapper`. Like HeroUI's it mounts with the first toast.
 */
function ToastOverlay({
  insets,
  contentWrapper = (toasts) => <>{toasts}</>,
}: Pick<ToastConfig, "insets" | "contentWrapper">): ReactNode {
  const toasts = useSyncExternalStore(subscribeToToasts, () => shownToasts);
  return toasts.length === 0 ? null : (
    <View testID="toast-overlay" style={{ paddingBottom: insets?.bottom }}>
      {contentWrapper(
        <View>
          {toasts.map(({ placement, height }, index) => (
            <div
              key={index}
              data-testid="toast"
              ref={(element) => {
                if (element !== null) {
                  placeInWindow(element, {
                    y: placement === "top" ? 0 : WINDOW.height - height,
                    height,
                  });
                }
              }}
            />
          ))}
        </View>,
      )}
    </View>
  );
}

type ToastConfig = Extract<HeroUINativeConfig["toast"], object>;

/** HeroUI's provider, which keeps its `config` and draws the toasts over its children. */
export function HeroUINativeProvider({
  config = {},
  children,
}: {
  config?: HeroUINativeConfig;
  children?: ReactNode;
}): ReactElement {
  renderedProviderConfigs.push(config);
  const toast = config.toast instanceof Object ? config.toast : {};
  return (
    <>
      <SafeAreaInsetsContext value={deviceInsets()}>
        <div data-testid="heroui-provider">{children}</div>
      </SafeAreaInsetsContext>
      <ToastOverlay {...toast} />
    </>
  );
}

type ToastStandInProps = { className?: string; children?: ReactNode };

/** HeroUI's `Toast`, drawn as a `div` that keeps its classes. */
function ToastRoot({ className, children }: ToastStandInProps): ReactElement {
  return (
    <div role="alert" className={className}>
      {children}
    </div>
  );
}

/** HeroUI's `Toast.Title`. */
function ToastTitle({ className, children }: ToastStandInProps): ReactElement {
  return <span className={className}>{children}</span>;
}

/** HeroUI's `Toast.Action`: a button with its classes. */
function ToastAction({
  className,
  children,
  onPress,
}: ToastStandInProps & { onPress?: () => void }): ReactElement {
  return (
    <button type="button" className={className} onClick={onPress}>
      {children}
    </button>
  );
}

export const Toast: typeof ToastRoot & { Title: typeof ToastTitle; Action: typeof ToastAction } =
  Object.assign(ToastRoot, { Title: ToastTitle, Action: ToastAction });

resetAfterEachTest(() => {
  renderedButtons.length = 0;
  renderedPressableFeedbacks.length = 0;
  renderedProviderConfigs.length = 0;
  shownToasts = [];
});
