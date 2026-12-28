import * as Sentry from "@sentry/react-native";

import { keepsBreadcrumb } from "./scrub.ts";

/**
 * Keeps off the native SDK what `beforeSend` drops, as a native crash report never passes it.
 * `Sentry.init` makes these two scopes write to the native one before it sets up an integration.
 */
export function nativeScopeIntegration(keptCategories: ReadonlySet<string>): {
  name: string;
  setup: () => void;
} {
  return {
    name: "NativeScope",
    setup() {
      for (const scope of [Sentry.getGlobalScope(), Sentry.getIsolationScope()]) {
        // The methods of the class write to the scope of JavaScript alone.
        scope.setExtra = (key, value) => Sentry.Scope.prototype.setExtra.call(scope, key, value);
        scope.setExtras = (extras) => Sentry.Scope.prototype.setExtras.call(scope, extras);

        const addBreadcrumb = scope.addBreadcrumb.bind(scope);
        scope.addBreadcrumb = (breadcrumb, maxBreadcrumbs) =>
          keepsBreadcrumb(breadcrumb, keptCategories)
            ? addBreadcrumb(breadcrumb, maxBreadcrumbs)
            : scope;
      }
    },
  };
}
