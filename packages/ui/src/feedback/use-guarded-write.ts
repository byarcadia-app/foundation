import { useRef } from "react";

import { rethrowLater } from "#src/provider/rethrow-later.ts";
import { useUi } from "#src/provider/ui-provider.tsx";

import { showNotice } from "./alerts.ts";
import type { NoticeContent } from "./alerts.ts";

/**
 * One write in flight per hook instance, not per screen, and one door for what a failed one reports
 * and shows. The guard is a ref, not state: only a ref closes the frame in which two taps both see
 * the render before `isDisabled` lands. A throw from `onError` is rethrown later; the notice shows.
 */
export function useGuardedWrite<Operation extends string = never>(
  /**
   * The write's tag in the app's `Operation`, the union `createErrorReporter<Operation>()` takes,
   * passed to `onError` as `operation`. A call that names no union takes no tag.
   */
  operation: NoInfer<Operation>,
  /** What the person reads when the write fails. */
  notice: Required<Pick<NoticeContent, "title" | "message">>,
): (write: () => Promise<void>) => Promise<void> {
  const { labels, onError } = useUi("useGuardedWrite");
  const isWriting = useRef(false);

  return async (write) => {
    if (isWriting.current) {
      return;
    }

    isWriting.current = true;

    try {
      await write();
    } catch (cause) {
      try {
        onError?.(cause, { operation });
      } catch (thrown) {
        rethrowLater(thrown);
      }
      showNotice(notice, labels);
    } finally {
      isWriting.current = false;
    }
  };
}
