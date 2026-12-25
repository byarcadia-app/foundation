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

  it.each([
    { code: "ERR_NO_FILE", kind: "a fixed word" },
    { code: 257, kind: "a whole number" },
    { code: -1009, kind: "a negative whole number" },
  ])("keeps the code of a thrown value when it is $kind", ({ code }) => {
    const { captureException } = createErrorReporter<Operation>();

    captureException(
      { message: "What I am grateful for today", code },
      { operation: "settings.export-journal" },
    );

    expect(Sentry.captureException).toHaveBeenCalledExactlyOnceWith(
      new Error(`A thrown non-Error value: ${code}`),
      { tags: { operation: "settings.export-journal" } },
    );
  });

  it.each([
    { cause: { code: "Dear diary" }, kind: "a code in a person's words" },
    { cause: { code: "ERR_NO_FILE Dear diary" }, kind: "a fixed word with text after it" },
    { cause: { code: "ERR_NO_FILE\nDear diary" }, kind: "a fixed word with a line after it" },
    { cause: { code: "ERR_NO_FILE\n" }, kind: "a fixed word with a line break after it" },
    { cause: { code: "48123456789" }, kind: "a code of digits in a string" },
    { cause: { code: 52.2297 }, kind: "a fraction" },
    { cause: { code: Number.NaN }, kind: "a code that is no number" },
    { cause: { code: { text: "Dear diary" } }, kind: "an object as its code" },
    { cause: { code: ["ERR_NO_FILE"] }, kind: "a list as its code" },
    { cause: { message: "Dear diary" }, kind: "no code" },
    { cause: null, kind: "null" },
    { cause: undefined, kind: "undefined" },
    { cause: 257, kind: "a bare number" },
    { cause: "ERR_NO_FILE", kind: "a bare word" },
  ])("reports nothing of a thrown value with $kind", ({ cause }) => {
    const { captureException } = createErrorReporter<Operation>();

    captureException(cause, { operation: "post.create" });

    expect(Sentry.captureException).toHaveBeenCalledExactlyOnceWith(
      new Error("A thrown non-Error value"),
      { tags: { operation: "post.create" } },
    );
  });

  it("reports the code it checked when a getter answers another one later", () => {
    const { captureException } = createErrorReporter<Operation>();
    const codes = ["ERR_NO_FILE", "Dear diary"];
    const cause = {
      get code() {
        return codes.shift();
      },
    };

    captureException(cause, { operation: "post.create" });

    expect(Sentry.captureException).toHaveBeenCalledExactlyOnceWith(
      new Error("A thrown non-Error value: ERR_NO_FILE"),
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
