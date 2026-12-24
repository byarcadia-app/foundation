import { Alert, cn } from "heroui-native";
import { useEffect, useState } from "react";
import type { ReactElement, ReactNode } from "react";

/** A read quicker than this shows no loading form, so it causes no flash. */
const LOADING_DELAY_MS = 300;

/** What the component reads of a query result, such as TanStack Query's. */
export type ScreenQuery<Data> = {
  /** `undefined` until a read succeeds. */
  data: Data | undefined;
  isError: boolean;
  refetch: () => void;
};

export type QueryScreenStateProps<Data> = {
  query: ScreenQuery<Data>;
  isEmpty: (data: Data) => boolean;
  loading: ReactNode;
  empty: ReactNode;
  failed: (retry: () => void) => ReactNode;
  refreshFailedNotice: string;
  noticeClassName?: string;
  /** `content` hands the notice to `children`, for a list that fills the screen to place. */
  noticePlacement?: "ahead" | "content";
  /** `notice` is `null` unless a refresh failed and `noticePlacement` is `content`. */
  children: (data: Data, notice: ReactElement | null) => ReactNode;
};

/** Mounts as a loading starts, so each one waits anew. */
function Delayed({ children }: { children: ReactNode }): ReactNode {
  const [isDue, setIsDue] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setIsDue(true), LOADING_DELAY_MS);
    return () => clearTimeout(timer);
  }, []);

  return isDue ? children : null;
}

export function QueryScreenState<Data>({
  query,
  isEmpty,
  loading,
  empty,
  failed,
  refreshFailedNotice,
  noticeClassName,
  noticePlacement = "ahead",
  children,
}: QueryScreenStateProps<Data>): ReactNode {
  const { data, isError } = query;

  if (data !== undefined) {
    const notice = isError ? (
      <Alert status="warning" className={cn(noticeClassName) ?? ""}>
        <Alert.Indicator />
        <Alert.Content>
          <Alert.Title>{refreshFailedNotice}</Alert.Title>
        </Alert.Content>
      </Alert>
    ) : null;
    const isDataEmpty = isEmpty(data);
    // The empty form takes no notice, so it always stands ahead of it.
    const isPlacedByContent = noticePlacement === "content" && !isDataEmpty;

    // The `null` keeps the content's place in the tree, so the notice never remounts it.
    return (
      <>
        {isPlacedByContent ? null : notice}
        {isDataEmpty ? empty : children(data, isPlacedByContent ? notice : null)}
      </>
    );
  }

  if (isError) {
    return failed(() => query.refetch());
  }

  return <Delayed>{loading}</Delayed>;
}
