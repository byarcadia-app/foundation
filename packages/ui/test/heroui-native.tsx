import type { ThemeColor } from "heroui-native";
import type { ReactElement, ReactNode } from "react";

export type RenderedButton = {
  variant?: string;
  isIconOnly?: boolean;
  size?: string;
  hitSlop?: number;
  isDisabled?: boolean;
  className?: string;
  accessibilityLabel?: string;
  testID?: string;
};

type ButtonProps = RenderedButton & { children?: ReactNode; onPress?: () => void };

/** The props of every HeroUI `Button` rendered, in order. */
export const renderedButtons: RenderedButton[] = [];

/** HeroUI's `Button` as the app sees it: a disabled one takes no press, and its label names it. */
function ButtonRoot({ children, onPress, ...props }: ButtonProps): ReactElement {
  renderedButtons.push(props);
  return (
    <button
      type="button"
      className={props.className}
      aria-label={props.accessibilityLabel}
      aria-disabled={props.isDisabled}
      data-testid={props.testID}
      data-heroui-variant={props.variant}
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

/** HeroUI's `cn`, without the tailwind-merge pass: the classes, in order, without the falsy ones. */
export function cn(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(" ");
}

type TypographyProps = {
  children?: ReactNode;
  type?: string;
  color?: string;
  weight?: string;
  numberOfLines?: number;
};

/** HeroUI's `Typography`, drawn as a `span` that keeps its type, colour, weight and line limit. */
export function Typography({
  children,
  type,
  color,
  weight,
  numberOfLines,
}: TypographyProps): ReactElement {
  return (
    <span
      data-type={type}
      data-color={color}
      data-weight={weight}
      data-number-of-lines={numberOfLines}>
      {children}
    </span>
  );
}
