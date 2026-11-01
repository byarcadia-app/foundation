import { ReactNativeOptions } from "@sentry/react-native";
type ErrorReporter<Operation extends string> = {
  captureException: (cause: unknown, context: {
    operation: Operation;
  }) => void;
  /** For a `.catch` on work nobody awaits, so its rejection is reported instead of dropped. */
  reportRejection: (operation: Operation) => (cause: unknown) => void;
};
export declare function createErrorReporter<Operation extends string>(): ErrorReporter<Operation>;
type SentryOptionsConfig = {
  dsn: string | undefined;
  environment: string;
  /** The breadcrumb categories an event may carry; every other breadcrumb is dropped. */
  keptBreadcrumbCategories: readonly string[];
};
/** Options for the app's own `Sentry.init`: errors only, never content and never the screen. */
export declare function createSentryOptions({ dsn, environment, keptBreadcrumbCategories }: SentryOptionsConfig): ReactNativeOptions;
export type { ErrorReporter, SentryOptionsConfig };