import type { ReactNativeOptions } from "@sentry/react-native";

import { keepsBreadcrumb, scrubEvent } from "./scrub.ts";

export type SentryOptionsConfig = {
  dsn: string | undefined;
  environment: string;
  /** The breadcrumb categories an event may carry; every other breadcrumb is dropped. */
  keptBreadcrumbCategories: readonly string[];
};

/** Options for the app's own `Sentry.init`: errors only, never content and never the screen. */
export function createSentryOptions({
  dsn,
  environment,
  keptBreadcrumbCategories,
}: SentryOptionsConfig): ReactNativeOptions {
  const keptBreadcrumbs = new Set(keptBreadcrumbCategories);

  return {
    dsn,
    // Development never reports: the reporter logs there instead.
    enabled: !__DEV__ && dsn !== undefined,
    environment,
    sampleRate: 1,
    // `sendDefaultPii` stays unset, which is off: when on, integrations attach personal data.
    attachScreenshot: false,
    attachViewHierarchy: false,
    enableAutoSessionTracking: true,
    beforeSend: (event) => scrubEvent(event, keptBreadcrumbs),
    beforeBreadcrumb: (breadcrumb) =>
      keepsBreadcrumb(breadcrumb, keptBreadcrumbs) ? breadcrumb : null,
  };
}
