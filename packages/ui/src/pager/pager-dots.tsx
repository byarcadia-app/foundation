import { cn } from "heroui-native";
import type { ReactElement } from "react";
import { View } from "react-native";

/** Class names for the parts of `PagerDots`. */
export type PagerDotsClassNames = {
  /** Every dot, on top of its size and shape. */
  readonly dot?: string;
  /** The dot of the shown page, on top of `dot`. */
  readonly activeDot?: string;
};

export type PagerDotsProps = {
  /** The shown page, from 0. */
  page: number;
  /** How many pages the pager has. */
  total: number;
  /** The words VoiceOver reads for the dots, `page` from 0. The package ships no copy. */
  label: (page: number, total: number) => string;
  classNames?: PagerDotsClassNames;
  testID?: string;
};

/** One dot per page under a `SwipePager`, read by VoiceOver as one image. */
export function PagerDots({
  page,
  total,
  label,
  classNames,
  testID,
}: PagerDotsProps): ReactElement {
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={label(page, total)}
      className="flex-row justify-center gap-2"
      testID={testID}>
      {Array.from({ length: total }, (_, index) => {
        const isShown = index === page;
        return (
          <View
            key={index}
            className={
              cn(
                "size-2 rounded-full",
                isShown ? "bg-foreground" : "bg-foreground/25",
                classNames?.dot,
                isShown && classNames?.activeDot,
              ) ?? ""
            }
          />
        );
      })}
    </View>
  );
}
