// Imported for its side effect, first in the root layout: Sentry starts once, before other code.
import { createSentryOptions } from "@byarcadia-app/error-reporting";
import * as Sentry from "@sentry/react-native";

import { env } from "@/config";

Sentry.init(
  createSentryOptions({
    dsn: env.sentryDsn,
    environment: env.environment ?? "unknown",
    keptBreadcrumbCategories: ["expo.updates"],
  }),
);
