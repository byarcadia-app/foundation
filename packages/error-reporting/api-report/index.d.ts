import { ReactNode } from "react";
import { ReactNativeOptions } from "@sentry/react-native";
type ErrorReporter<Operation extends string> = {
  captureException: (cause: unknown, context: {
    operation: Operation;
  }) => void;
  /** For a `.catch` on work nobody awaits, so its rejection is reported instead of dropped. */
  reportRejection: (operation: Operation) => (cause: unknown) => void;
};
export declare function createErrorReporter<Operation extends string>(): ErrorReporter<Operation>;
/** What expo-router hands the `ErrorBoundary` a route exports. */
type ErrorBoundaryProps = {
  error: Error;
  /** Remounts the route that threw. */
  retry: () => Promise<void>;
};
type RenderErrorProps = {
  error: Error;
  /** Retries the route. A rejection is reported under `render`; the screen awaits nothing. */
  retry: () => void;
};
type ErrorBoundaryConfig = {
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
/**
 * Builds the component a root layout exports as `ErrorBoundary`. It reports the render error once
 * under the operation `render` and draws the app's `renderError`. It draws no UI of its own.
 */
export declare function createErrorBoundary({ reporter, renderError, onReported }: ErrorBoundaryConfig): (props: ErrorBoundaryProps) => ReactNode;
type SentryOptionsConfig = {
  dsn: string | undefined;
  environment: string;
  /** The breadcrumb categories an event may carry; every other breadcrumb is dropped. */
  keptBreadcrumbCategories: readonly string[];
};
/** Options for the app's own `Sentry.init`: errors only, never the screen, and no content but the message of a native crash. */
export declare function createSentryOptions({ dsn, environment, keptBreadcrumbCategories }: SentryOptionsConfig): ReactNativeOptions;
export type { ErrorBoundaryConfig, ErrorBoundaryProps, ErrorReporter, RenderErrorProps, SentryOptionsConfig };