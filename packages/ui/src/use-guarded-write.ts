import { useRef } from "react";

import { showNotice } from "./alerts.ts";
import type { NoticeContent } from "./alerts.ts";
import { useUi } from "./ui-provider.tsx";

/**
 * One write in flight per screen, and one door for what a failed one reports and shows. The guard is
 * a ref, not state: two taps in one frame both see the render before `isDisabled` lands, and only a
 * ref closes that frame. After the notice the next tap retries.
 */
export function useGuardedWrite(
  /** The write's name, passed to the app's `onError` as `operation`. */
  operation: string,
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
      onError?.(cause, { operation });
      showNotice(notice, labels);
    } finally {
      isWriting.current = false;
    }
  };
}
