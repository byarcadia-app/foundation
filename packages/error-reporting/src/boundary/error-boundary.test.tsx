import * as Sentry from "@sentry/react-native";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { StrictMode, useEffect } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";

import { createErrorBoundary, createErrorReporter } from "#src/index.ts";
import type { ErrorReporter } from "#src/index.ts";

type Operation = "post.create" | "render";

const RETRY_LABEL = "Try again";

/** What expo-router hands its `ErrorBoundary` export. */
function boundaryProps(error: Error, retry: () => Promise<void> = () => Promise.resolve()) {
  return { error, retry };
}

describe("the boundary", () => {
  beforeEach(() => {
    vi.stubGlobal("__DEV__", false);
  });

  it("reports the render error once, tagged render, and draws the app's screen", () => {
    const reporter = createErrorReporter<Operation>();
    const ErrorBoundary = createErrorBoundary({
      reporter,
      renderError: ({ error }) => <p>{error.message}</p>,
    });
    const error = new Error("Cannot read property of undefined");

    const { rerender } = render(
      <StrictMode>
        <ErrorBoundary {...boundaryProps(error)} />
      </StrictMode>,
    );
    rerender(
      <StrictMode>
        <ErrorBoundary {...boundaryProps(error)} />
      </StrictMode>,
    );

    expect(screen.getByText("Cannot read property of undefined")).toBeTruthy();
    expect(Sentry.captureException).toHaveBeenCalledExactlyOnceWith(error, {
      tags: { operation: "render" },
    });
  });

  it("reports a new error the boundary is handed after the first", () => {
    const reporter = createErrorReporter<Operation>();
    const ErrorBoundary = createErrorBoundary({ reporter, renderError: () => null });
    const first = new Error("first");
    const second = new Error("second");

    const { rerender } = render(<ErrorBoundary {...boundaryProps(first)} />);
    rerender(<ErrorBoundary {...boundaryProps(second)} />);

    expect(Sentry.captureException).toHaveBeenCalledTimes(2);
    expect(Sentry.captureException).toHaveBeenLastCalledWith(second, {
      tags: { operation: "render" },
    });
  });

  it("calls onReported with the error, after the report and before the screen's effects run", () => {
    const calls: string[] = [];
    vi.mocked(Sentry.captureException).mockImplementation(() => {
      calls.push("reported");
      return "event-id";
    });
    const onReported = vi.fn(() => {
      calls.push("onReported");
    });
    function Screen() {
      useEffect(() => {
        calls.push("screen mounted");
      }, []);

      return null;
    }
    const ErrorBoundary = createErrorBoundary({
      reporter: createErrorReporter<Operation>(),
      renderError: () => <Screen />,
      onReported,
    });
    const error = new Error("boom");

    render(<ErrorBoundary {...boundaryProps(error)} />);

    expect(onReported).toHaveBeenCalledExactlyOnceWith(error);
    expect(calls).toEqual(["reported", "onReported", "screen mounted"]);
  });

  describe("an app callback that throws", () => {
    afterEach(() => {
      vi.useRealTimers();
    });

    it("runs onReported when captureException throws, and rethrows the capture's error on a later task", () => {
      const captureBug = new Error("Sentry is down");
      const reporter: ErrorReporter<"render"> = {
        captureException: () => {
          throw captureBug;
        },
        reportRejection: () => () => {},
      };
      const onReported = vi.fn();
      const ErrorBoundary = createErrorBoundary({
        reporter,
        renderError: ({ error }) => <p>{error.message}</p>,
        onReported,
      });
      const error = new Error("boom");
      vi.useFakeTimers({ toFake: ["setTimeout"] });

      render(<ErrorBoundary {...boundaryProps(error)} />);

      expect(screen.getByText("boom")).toBeTruthy();
      expect(onReported).toHaveBeenCalledExactlyOnceWith(error);
      expect(() => vi.runOnlyPendingTimers()).toThrow(captureBug);
    });

    it("keeps the crash screen when onReported throws, and rethrows its error on a later task", () => {
      const splashBug = new Error("hiding the splash failed");
      const ErrorBoundary = createErrorBoundary({
        reporter: createErrorReporter<Operation>(),
        renderError: ({ error }) => <p>{error.message}</p>,
        onReported: () => {
          throw splashBug;
        },
      });
      vi.useFakeTimers({ toFake: ["setTimeout"] });

      render(<ErrorBoundary {...boundaryProps(new Error("boom"))} />);

      expect(screen.getByText("boom")).toBeTruthy();
      expect(() => vi.runOnlyPendingTimers()).toThrow(splashBug);
    });
  });

  describe("retry", () => {
    const ErrorBoundary = createErrorBoundary({
      reporter: createErrorReporter<Operation>(),
      renderError: ({ retry }) => (
        <button
          type="button"
          onClick={() => {
            retry();
          }}>
          {RETRY_LABEL}
        </button>
      ),
    });

    it("hands the app's screen a retry that calls expo-router's", async () => {
      const retry = vi.fn(() => Promise.resolve());

      render(<ErrorBoundary {...boundaryProps(new Error("boom"), retry)} />);
      await act(async () => {
        fireEvent.click(screen.getByText(RETRY_LABEL));
      });

      expect(retry).toHaveBeenCalledOnce();
      // Only the render error: a retry that resolves reports nothing.
      expect(Sentry.captureException).toHaveBeenCalledOnce();
    });

    it("reports a rejected retry, tagged render", async () => {
      const failure = new Error("Reload failed");

      render(
        <ErrorBoundary {...boundaryProps(new Error("boom"), () => Promise.reject(failure))} />,
      );
      await act(async () => {
        fireEvent.click(screen.getByText(RETRY_LABEL));
      });

      expect(Sentry.captureException).toHaveBeenLastCalledWith(failure, {
        tags: { operation: "render" },
      });
      expect(Sentry.captureException).toHaveBeenCalledTimes(2);
    });

    it("reports a retry that throws before it returns a promise", async () => {
      const failure = new Error("Router not ready");

      render(
        <ErrorBoundary
          {...boundaryProps(new Error("boom"), () => {
            throw failure;
          })}
        />,
      );
      await act(async () => {
        fireEvent.click(screen.getByText(RETRY_LABEL));
      });

      expect(Sentry.captureException).toHaveBeenLastCalledWith(failure, {
        tags: { operation: "render" },
      });
    });
  });
});
