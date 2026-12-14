import { Fragment } from "react";
import type { ComponentType, ReactElement, ReactNode } from "react";

import { hostRef } from "./react-native.tsx";
import { scrollerProps } from "./scroll-view.tsx";
import type { ScrollProps } from "./scroll-view.tsx";

type FlatListProps<Item> = ScrollProps & {
  data: readonly Item[];
  renderItem: (info: { item: Item; index: number }) => ReactNode;
  keyExtractor: (item: Item, index: number) => string;
  ListHeaderComponent?: ReactNode;
  ListFooterComponent?: ReactNode;
  ItemSeparatorComponent?: ComponentType;
};

/** `Animated.FlatList`, drawn whole: the header, each item with a separator between two, the footer. */
export function FlatList<Item>({
  data,
  renderItem,
  keyExtractor,
  ListHeaderComponent,
  ListFooterComponent,
  ItemSeparatorComponent: Separator,
  contentContainerClassName,
  contentContainerStyle,
  ...scroll
}: FlatListProps<Item>): ReactElement {
  return (
    <div {...scrollerProps(scroll, "flat-list")}>
      <div
        className={contentContainerClassName}
        ref={hostRef(undefined, contentContainerStyle)}
        data-padding-top={contentContainerStyle?.paddingTop}>
        {ListHeaderComponent}
        {data.map((item, index) => (
          <Fragment key={keyExtractor(item, index)}>
            {index > 0 && Separator !== undefined ? <Separator /> : null}
            {renderItem({ item, index })}
          </Fragment>
        ))}
        {ListFooterComponent}
      </div>
    </div>
  );
}
