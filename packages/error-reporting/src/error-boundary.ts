import { type ReactNode, useLayoutEffect, useRef } from "react";

import type { ErrorReporter } from "./error-reporter.ts";

/** What expo-router hands the `ErrorBoundary` a route exports. */
export type ErrorBoundaryProps = {
  error: Error;
  /** Remounts the route that threw. */
  retry: () => Promise<void>;
};

export type RenderErrorProps = {
  error: Error;
  /** Retries the route. A rejection is reported under `render`; the screen awaits nothing. */
  retry: () => void;
};

export type ErrorBoundaryConfig = {
  /** The app's reporter. Its `Operation` union includes `"render"`. */
  reporter: ErrorReporter<"render">;
  /**
   * The app's crash screen. The boundary renders in place of the root layout, so no provider of the
   * layout stands above this screen.
   */
  renderError: (props: RenderErrorProps) => ReactNode;
  /**
   * Called once for each error, after the report: the app hides its splash screen here, as the
   * overlay that would hide it is gone with the layout.
   */
  onReported?: (error: Error) => void;
};

function rethrowLater(cause: unknown): void {
  setTimeout(() => {
    throw cause;
  }, 0);
}

/**
 * Builds the component a root layout exports as `ErrorBoundary`. It reports the render error once
 * under the operation `render` and draws the app's `renderError`. It draws no UI of its own.
 */
export function createErrorBoundary({
  reporter,
  renderError,
  onReported,
}: ErrorBoundaryConfig): (props: ErrorBoundaryProps) => ReactNode {
  const reportRetryRejection = reporter.reportRejection("render");

  return function ErrorBoundary({ error, retry }: ErrorBoundaryProps): ReactNode {
    // A re-render with the same error, or StrictMode's second run of an effect, reports nothing.
    const lastReported = useRef<Error>(undefined);

    // A layout effect runs in the commit that mounts the screen, before any `useEffect` of its own.
    useLayoutEffect(() => {
      if (lastReported.current === error) {
        return;
      }
      lastReported.current = error;
      // The Package has no `onError`: a throw from the reporter or the app's `onReported` goes to
      // the global handler on a later task, and the screen still draws (ADR 0007).
      try {
        reporter.captureException(error, { operation: "render" });
      } catch (thrown) {
        rethrowLater(thrown);
      }
      try {
        onReported?.(error);
      } catch (thrown) {
        rethrowLater(thrown);
      }
    }, [error]);

    return renderError({
      error,
      retry: () => {
        // The async wrapper turns a synchronous throw of `retry` into a rejection too.
        (async () => {
          await retry();
        })().catch(reportRetryRejection);
      },
    });
  };
}
