import type { ReactNativeOptions } from "@sentry/react-native";

import { nativeScopeIntegration } from "./native-scope.ts";
import { keepsBreadcrumb, scrubEvent } from "./scrub.ts";
import { sharedUserIntegration } from "./shared-user.ts";

export type SentryOptionsConfig = {
  dsn: string | undefined;
  environment: string;
  /** The breadcrumb categories an event may carry; every other breadcrumb is dropped. */
  keptBreadcrumbCategories: readonly string[];
};

/** Options for the app's own `Sentry.init`: errors only, never the screen, and no content but the message of a native crash. */
export function createSentryOptions({
  dsn,
  environment,
  keptBreadcrumbCategories,
}: SentryOptionsConfig): ReactNativeOptions {
  const keptCategories = new Set(keptBreadcrumbCategories);
  // Development never reports: the reporter logs there instead.
  const enabled = !__DEV__ && dsn !== undefined;

  return {
    dsn,
    enabled,
    // Android's native SDK does not read `enabled`, and would send a crash of a development build.
    enableNative: enabled,
    environment,
    sampleRate: 1,
    // `sendDefaultPii` stays unset, which is off: when on, integrations attach personal data.
    attachScreenshot: false,
    attachViewHierarchy: false,
    // A session would leave the device at each use of the app, with no error to report.
    enableAutoSessionTracking: false,
    // The native SDKs record these with no filter, and a screen's title or a request's URL is in them.
    enableAutoBreadcrumbTracking: false,
    enableNetworkBreadcrumbs: false,
    enableActivityLifecycleBreadcrumbs: false,
    enableAppLifecycleBreadcrumbs: false,
    enableSystemEventBreadcrumbs: false,
    enableAppComponentBreadcrumbs: false,
    enableNetworkEventBreadcrumbs: false,
    // The memory near a crash can hold what a person wrote.
    enableMemoryIntrospection: false,
    integrations: [sharedUserIntegration, nativeScopeIntegration(keptCategories)],
    beforeSend: (event) => scrubEvent(event, keptCategories),
    beforeBreadcrumb: (breadcrumb) =>
      keepsBreadcrumb(breadcrumb, keptCategories) ? breadcrumb : null,
  };
}
