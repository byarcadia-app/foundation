import * as Sentry from "@sentry/react-native";
import { beforeEach, describe, expect, it, vi } from "vite-plus/test";

import { createErrorReporter } from "#src/index.ts";

type Operation = "post.create" | "settings.export-journal";

describe("in a release build", () => {
  beforeEach(() => {
    vi.stubGlobal("__DEV__", false);
  });

  it("reports the error tagged with its operation", () => {
    const { captureException } = createErrorReporter<Operation>();
    const error = new Error("Failed query: insert into posts");

    captureException(error, { operation: "post.create" });

    expect(Sentry.captureException).toHaveBeenCalledExactlyOnceWith(error, {
      tags: { operation: "post.create" },
    });
  });

  it("reports a thrown value that is not an Error without the value", () => {
    const { captureException } = createErrorReporter<Operation>();

    captureException("What I am grateful for today", { operation: "post.create" });

    expect(Sentry.captureException).toHaveBeenCalledExactlyOnceWith(
      new Error("A thrown non-Error value"),
      { tags: { operation: "post.create" } },
    );
  });

  it("reports a rejection as a catch handler, tagged with its operation", async () => {
    const { reportRejection } = createErrorReporter<Operation>();
    const error = new Error("Disk full");

    await Promise.reject(error).catch(reportRejection("settings.export-journal"));

    expect(Sentry.captureException).toHaveBeenCalledExactlyOnceWith(error, {
      tags: { operation: "settings.export-journal" },
    });
  });
});

describe("in a development build", () => {
  beforeEach(() => {
    vi.stubGlobal("__DEV__", true);
  });

  it("logs the error with its operation instead of reporting it", () => {
    const log = vi.spyOn(console, "log").mockReturnValue(undefined);
    const { captureException } = createErrorReporter<Operation>();
    const error = new Error("Failed query: insert into posts");

    captureException(error, { operation: "post.create" });

    expect(log).toHaveBeenCalledExactlyOnceWith("[sentry] post.create", error);
    expect(Sentry.captureException).not.toHaveBeenCalled();
  });
});
