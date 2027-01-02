import { dayKey } from "#src/days-opened/days-opened.ts";
import type { createReport } from "#src/errors/report-error.ts";

/** Where the app keeps the day of the last failure, as a `YYYY-MM-DD` key; `null` for none. */
export type FailureDayStorage = {
  read: () => string | null;
  write: (day: string) => void;
};

type FailureDay = {
  note: () => void;
  /** Whether a failure was noted on the day of a date; a storage nobody can read counts as one. */
  isNotedOn: (...dates: readonly Date[]) => boolean;
};

/** The day of the last failure, in memory and, when the app passes `storage`, in the app's storage. */
export function createFailureDay(
  storage: FailureDayStorage | undefined,
  report: ReturnType<typeof createReport>,
): FailureDay {
  let ownDay: string | null = null;
  let writtenDay: string | null = null;
  let isWriting = false;

  const note: FailureDay["note"] = () => {
    const today = dayKey(new Date());
    ownDay = today;
    // An `onError` that notes the failure of this write would loop otherwise.
    if (isWriting || writtenDay === today) {
      return;
    }

    isWriting = true;
    try {
      storage?.write(today);
      writtenDay = today;
    } catch (cause) {
      report(cause, "failureDay");
    } finally {
      isWriting = false;
    }
  };

  const isNotedOn: FailureDay["isNotedOn"] = (...dates) => {
    const days = dates.map(dayKey);
    if (ownDay !== null && days.includes(ownDay)) {
      return true;
    }

    try {
      const stored = storage?.read();
      return Boolean(stored && days.includes(stored));
    } catch (cause) {
      report(cause, "failureDay");
      return true;
    }
  };

  return { note, isNotedOn };
}
