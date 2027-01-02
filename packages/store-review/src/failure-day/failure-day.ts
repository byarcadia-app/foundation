import { dayKey } from "#src/days-opened/days-opened.ts";
import type { createReport } from "#src/errors/report-error.ts";

/** Where the app keeps the day of the last failure, as a `YYYY-MM-DD` key; `null` for none. */
export type FailureDayStorage = {
  read: () => string | null;
  write: (day: string) => void;
};

type FailureDay = {
  note: () => void;
  /** Whether a failure was noted on the day of `now`; a storage nobody can read counts as one. */
  isNotedOn: (now: Date) => boolean;
};

/** The day of the last failure, in memory and, when the app passes `storage`, in the app's storage. */
export function createFailureDay(
  storage: FailureDayStorage | undefined,
  report: ReturnType<typeof createReport>,
): FailureDay {
  let ownDay: string | null = null;

  const note: FailureDay["note"] = () => {
    const today = dayKey(new Date());
    // Once a day: an `onError` that notes the failure of this write would loop otherwise.
    if (ownDay === today) {
      return;
    }

    ownDay = today;
    try {
      storage?.write(today);
    } catch (cause) {
      report(cause, "failureDay");
    }
  };

  const isNotedOn: FailureDay["isNotedOn"] = (now) => {
    const day = dayKey(now);
    if (ownDay === day) {
      return true;
    }

    try {
      return storage?.read() === day;
    } catch (cause) {
      report(cause, "failureDay");
      return true;
    }
  };

  return { note, isNotedOn };
}
