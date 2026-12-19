export { createErrorBoundary } from "#src/boundary/error-boundary.ts";
export type {
  ErrorBoundaryConfig,
  ErrorBoundaryProps,
  RenderErrorProps,
} from "#src/boundary/error-boundary.ts";

export { createErrorReporter } from "#src/reporter/error-reporter.ts";
export type { ErrorReporter } from "#src/reporter/error-reporter.ts";

export { createSentryOptions } from "#src/sentry-options/sentry-options.ts";
export type { SentryOptionsConfig } from "#src/sentry-options/sentry-options.ts";
