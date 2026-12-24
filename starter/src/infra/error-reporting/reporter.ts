import { createErrorReporter } from "@byarcadia-app/error-reporting";

import type { Operation } from "./operation";

export const { captureException, reportRejection } = createErrorReporter<Operation>();
