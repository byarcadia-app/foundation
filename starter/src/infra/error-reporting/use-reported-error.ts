import { useEffect } from "react";

import { onceReporter } from "./once-reporter";
import type { Operation } from "./operation";
import { captureException } from "./reporter";

const reportOnce = onceReporter<Operation>(captureException);

/** Reports the error a read failed with, once for each new one, under `operation`. */
export function useReportedError(error: Error | null, operation: Operation): void {
  useEffect(() => {
    reportOnce(error, operation);
  }, [error, operation]);
}
