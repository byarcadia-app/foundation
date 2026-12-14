import { Fragment } from "react";
import type { ComponentType, ReactElement, ReactNode } from "react";

type FlatListProps<Item> = {
  data: readonly Item[];
  renderItem: (info: { item: Item; index: number }) => ReactNode;
  keyExtractor: (item: Item, index: number) => string;
  ListHeaderComponent?: ReactNode;
  ListFooterComponent?: ReactNode;
  ItemSeparatorComponent?: ComponentType;
  contentContainerClassName?: string;
  contentContainerStyle?: { paddingTop: number } | undefined;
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
}: FlatListProps<Item>): ReactElement {
  return (
    <div data-testid="flat-list">
      <div
        className={contentContainerClassName}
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
