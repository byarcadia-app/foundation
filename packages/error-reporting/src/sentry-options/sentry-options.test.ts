import type { Breadcrumb, ErrorEvent, ReactNativeOptions } from "@sentry/react-native";
import { beforeEach, describe, expect, it, vi } from "vite-plus/test";

import { createSentryOptions } from "#src/index.ts";

const DSN = "https://public@o0.ingest.sentry.io/0";

function optionsKeeping(keptBreadcrumbCategories: readonly string[]): ReactNativeOptions {
  return createSentryOptions({ dsn: DSN, environment: "production", keptBreadcrumbCategories });
}

async function send(event: ErrorEvent): Promise<ErrorEvent | null | undefined> {
  return optionsKeeping(["expo.updates"]).beforeSend?.(event, {});
}

function record(breadcrumb: Breadcrumb): Breadcrumb | null | undefined {
  return optionsKeeping(["expo.updates", "navigation"]).beforeBreadcrumb?.(breadcrumb);
}

describe("in a release build", () => {
  beforeEach(() => {
    vi.stubGlobal("__DEV__", false);
  });

  it("reports errors to the DSN, never the screen", () => {
    const options = createSentryOptions({
      dsn: DSN,
      environment: "production",
      keptBreadcrumbCategories: [],
    });

    expect(options).toMatchObject({
      dsn: DSN,
      enabled: true,
      environment: "production",
      sampleRate: 1,
      attachScreenshot: false,
      attachViewHierarchy: false,
      enableAutoSessionTracking: true,
    });
    expect(options).not.toHaveProperty("sendDefaultPii");
  });

  it("is off without a DSN", () => {
    const options = createSentryOptions({
      dsn: undefined,
      environment: "production",
      keptBreadcrumbCategories: [],
    });

    expect(options.enabled).toBe(false);
  });
});

describe("the scrub before an event is sent", () => {
  beforeEach(() => {
    vi.stubGlobal("__DEV__", false);
  });

  it("strips the params Drizzle appends to a failed query", async () => {
    const failedQuery = "Failed query: insert into posts (body) values (?)";
    const withParams = `${failedQuery}\nparams: What I am grateful for today`;

    const sent = await send({
      type: undefined,
      message: withParams,
      exception: {
        values: [
          { type: "Error", value: withParams },
          { type: "Error", value: "database or disk is full" },
        ],
      },
    });

    expect(sent).toEqual({
      type: undefined,
      message: failedQuery,
      exception: {
        values: [
          { type: "Error", value: failedQuery },
          { type: "Error", value: "database or disk is full" },
        ],
      },
    });
  });

  it("keeps the last segment of a file path out of an exception value and its causes", async () => {
    const directory = "file:///var/mobile/Containers/Data/Application/1A2B/Documents";
    const sent = await send({
      type: undefined,
      exception: {
        values: [
          {
            type: "Error",
            value: `Call to function 'FileSystem.write' has been rejected: Unable to write ${directory}/My private title.md`,
          },
          {
            type: "Error",
            value: `ENOENT: no such file '/data/user/0/app.example/files/Dear diary.md'`,
          },
          { type: "Error", value: "Share sheet closed" },
        ],
      },
    });

    expect(sent?.exception?.values).toEqual([
      {
        type: "Error",
        value: `Call to function 'FileSystem.write' has been rejected: Unable to write ${directory}/<file>`,
      },
      { type: "Error", value: `ENOENT: no such file '/data/user/0/app.example/files/<file>'` },
      { type: "Error", value: "Share sheet closed" },
    ]);
  });

  it("scrubs every path of a message, and the event message too", async () => {
    const sent = await send({
      type: undefined,
      message: "cannot move file:///var/mobile/x/a b.md /storage/emulated/0/x/c.md",
      exception: {
        values: [{ type: "Error", value: "copy /private/var/x/y/one.md /Users/me/two.md" }],
      },
    });

    expect(sent?.message).toBe(
      "cannot move file:///var/mobile/x/<file> /storage/emulated/0/x/<file>",
    );
    expect(sent?.exception?.values?.[0]?.value).toBe(
      "copy /private/var/x/y/<file> /Users/me/<file>",
    );
  });

  it("drops the extra data", async () => {
    const sent = await send({
      type: undefined,
      message: "Export failed",
      extra: { entry: "What I am grateful for today" },
    });

    expect(sent).toEqual({ type: undefined, message: "Export failed" });
  });

  it("keeps only the breadcrumbs of a listed category", async () => {
    const sent = await send({
      type: undefined,
      breadcrumbs: [
        { category: "expo.updates", message: "Update downloaded" },
        { category: "ui.input", message: "What I am grateful for today" },
        { category: "sentry.event", message: "Export failed" },
        { message: "A breadcrumb without a category" },
      ],
    });

    expect(sent?.breadcrumbs).toEqual([{ category: "expo.updates", message: "Update downloaded" }]);
  });
});

describe("a breadcrumb as it is recorded", () => {
  beforeEach(() => {
    vi.stubGlobal("__DEV__", false);
  });

  it("is kept when its category is listed", () => {
    const breadcrumb = { category: "navigation", message: "Opened settings" };

    expect(record(breadcrumb)).toBe(breadcrumb);
  });

  it("is dropped when its category is not listed", () => {
    expect(record({ category: "ui.input", message: "What I am grateful for today" })).toBeNull();
  });

  it("is dropped when it has no category", () => {
    expect(record({ message: "A breadcrumb without a category" })).toBeNull();
  });
});

describe("in a development build", () => {
  beforeEach(() => {
    vi.stubGlobal("__DEV__", true);
  });

  it("is off, although a DSN is set", () => {
    const options = createSentryOptions({
      dsn: DSN,
      environment: "development",
      keptBreadcrumbCategories: [],
    });

    expect(options.enabled).toBe(false);
  });
});
