import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

import * as Sentry from "@sentry/react-native";
import type { Breadcrumb, ErrorEvent, ReactNativeOptions } from "@sentry/react-native";
import { beforeEach, describe, expect, it, vi } from "vite-plus/test";

import { createSentryOptions } from "#src/index.ts";
import {
  getGlobalScope,
  getIsolationScope,
  hooks,
  isolationScope,
  nativeScope,
  resetScopes,
  setUser,
} from "#test/fake-sentry.ts";

const DSN = "https://public@o0.ingest.sentry.io/0";

function optionsKeeping(keptBreadcrumbCategories: readonly string[]): ReactNativeOptions {
  return createSentryOptions({ dsn: DSN, environment: "production", keptBreadcrumbCategories });
}

async function send(event: ErrorEvent): Promise<ErrorEvent | null | undefined> {
  return optionsKeeping(["expo.updates"]).beforeSend?.(event, {});
}

async function sentValue(value: string): Promise<string | undefined> {
  const sent = await send({ type: undefined, exception: { values: [{ type: "Error", value }] } });
  return sent?.exception?.values?.[0]?.value;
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
      enableAutoSessionTracking: false,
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

/** The callbacks the tested SDK takes out of the options before it starts the native SDK. */
function takenOutByTheSdk(): string[] {
  const wrapper = readFileSync(
    createRequire(import.meta.url).resolve("@sentry/react-native/dist/js/wrapper.js"),
    "utf8",
  );
  const list = /__rest\(options, \[([^\]]+)\]\)/.exec(wrapper)?.[1] ?? "";
  return list.split(",").map((name) => name.trim().slice(1, -1));
}

/** Runs what `Sentry.init` sets up, and returns the hook the SDK calls once the native one starts. */
function startSdk(keptBreadcrumbCategories: readonly string[] = []): () => void {
  const client = Sentry.getClient<Sentry.ReactNativeClient>();
  const { integrations } = optionsKeeping(keptBreadcrumbCategories);

  for (const integration of Array.isArray(integrations) ? integrations : []) {
    if (client !== undefined) {
      integration.setup?.(client);
    }
  }

  return () => hooks.get("afterInit")?.();
}

describe("the start of the native SDK", () => {
  beforeEach(() => {
    vi.stubGlobal("__DEV__", false);
  });

  // A function that crosses to iOS as `initialScope` crashes the app at launch.
  it("gets no function among the options", () => {
    const takenOut = takenOutByTheSdk();
    const crossing = Object.fromEntries(
      Object.entries(optionsKeeping([])).filter(([name]) => !takenOut.includes(name)),
    );

    expect(takenOut).toContain("beforeSend");
    // A function cannot be cloned, at any depth.
    expect(() => structuredClone(crossing)).not.toThrow();
  });
});

// A native crash passes neither `beforeSend` nor `beforeBreadcrumb`.
describe("what the native SDK holds for a native crash", () => {
  beforeEach(() => {
    vi.stubGlobal("__DEV__", false);
    resetScopes();
  });

  it.each([
    { name: "isolation", scope: getIsolationScope() },
    { name: "global", scope: getGlobalScope() },
  ])("is no extra data of the $name scope", ({ scope }) => {
    startSdk();

    scope.setExtra("entry", "What I am grateful for today");
    scope.setExtras({ draft: "Dear diary" });

    expect(nativeScope.extra).toEqual({});
    expect(scope.extra).toEqual({ entry: "What I am grateful for today", draft: "Dear diary" });
  });

  it("is only the breadcrumbs of a listed category, added to a scope directly too", () => {
    startSdk(["expo.updates"]);
    const kept = { category: "expo.updates", message: "Update downloaded" };

    getIsolationScope().addBreadcrumb(kept);
    getIsolationScope().addBreadcrumb({ category: "ui.input", message: "Dear diary" });
    getGlobalScope().addBreadcrumb({ message: "A breadcrumb without a category" });

    expect(nativeScope.breadcrumbs).toEqual([kept]);
  });

  it("is no breadcrumb of the native SDK's own and no memory near the crash", () => {
    expect(optionsKeeping(["expo.updates"])).toMatchObject({
      enableAutoBreadcrumbTracking: false,
      enableNetworkBreadcrumbs: false,
      enableActivityLifecycleBreadcrumbs: false,
      enableAppLifecycleBreadcrumbs: false,
      enableSystemEventBreadcrumbs: false,
      enableAppComponentBreadcrumbs: false,
      enableNetworkEventBreadcrumbs: false,
      enableMemoryIntrospection: false,
    });
  });
});

describe("the user of a report", () => {
  beforeEach(() => {
    vi.stubGlobal("__DEV__", false);
    resetScopes();
    hooks.clear();
  });

  it("is one shared user, set inside Sentry.init", () => {
    startSdk();

    expect(isolationScope.getUser()).toEqual({ id: "app" });
  });

  it("reaches the native SDK once it has started", () => {
    const afterNativeStart = startSdk();

    afterNativeStart();

    expect(setUser).toHaveBeenCalledExactlyOnceWith({ id: "app" });
  });

  it("stays the app's own when the app set one before the native SDK started", () => {
    const afterNativeStart = startSdk();
    isolationScope.setUser({ id: "tester" });

    afterNativeStart();

    expect(setUser).toHaveBeenCalledExactlyOnceWith({ id: "tester" });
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

  it("takes an apostrophe inside a word as part of the file name", async () => {
    expect(await sentValue("ENOENT: '/data/user/0/x/files/Mum's diary, l'été.md', open")).toBe(
      "ENOENT: '/data/user/0/x/files/<file>', open",
    );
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

  // The messages are Foundation's own, from its `FoundationErrors` strings.
  it.each([
    {
      message:
        "You don’t have permission to save the file “Nowe spotkanie.md” in the folder “shared”.",
      scrubbed: "You don’t have permission to save the file “<file>” in the folder “<file>”.",
    },
    {
      message:
        "“Dear diary.md” couldn’t be moved to “Mum’s letters” because there isn’t enough space.",
      scrubbed: "“<file>” couldn’t be moved to “<file>” because there isn’t enough space.",
    },
    {
      message:
        "Nie masz uprawnień do zachowania pliku „Nowe spotkanie.md” w\u00a0folderze „shared”.",
      scrubbed: "Nie masz uprawnień do zachowania pliku „<file>” w\u00a0folderze „<file>”.",
    },
    {
      message: "Die Datei „Liebes Tagebuch.md“ konnte nicht geöffnet werden.",
      scrubbed: "Die Datei „<file>“ konnte nicht geöffnet werden.",
    },
    {
      message: "Le fichier «\u00a0Cher journal.md\u00a0» n’existe pas.",
      scrubbed: "Le fichier «<file>» n’existe pas.",
    },
    {
      message: "檔案「親愛的日記.md」不存在。",
      scrubbed: "檔案「<file>」不存在。",
    },
  ])("keeps a name that a Cocoa message quotes out: $scrubbed", async ({ message, scrubbed }) => {
    expect(await sentValue(message)).toBe(scrubbed);
  });

  it.each([
    {
      name: "holds a quoted word",
      message: "The file “My “best” day.md” couldn’t be opened.",
      scrubbed: "The file “<file>” couldn’t be opened.",
    },
    {
      name: "holds two quoted words",
      message: "The file ““Best” and “worst”.md” doesn’t exist.",
      scrubbed: "The file “<file>” doesn’t exist.",
    },
    {
      name: "holds a quote mark of another language",
      message: "Die Datei „Mein “Tag” im Mai.md“ existiert nicht.",
      scrubbed: "Die Datei „<file>“ existiert nicht.",
    },
    {
      name: "holds a lone quote mark",
      message: "The file “The 5” pipe.md” couldn’t be opened.",
      scrubbed: "The file “<file>",
    },
    {
      name: "is cut short",
      message: "“Dear diary.md” couldn’t be moved to “Mum’s lett...",
      scrubbed: "“<file>",
    },
    {
      name: "stands in one mark on both sides",
      message: "Kunde inte öppna filen ”Kära dagbok.md”.",
      scrubbed: "Kunde inte öppna filen ”<file>”.",
    },
    {
      name: "stands beside another in one mark on both sides",
      message: "Du har inte behörighet att spara filen ”Kära dagbok.md” i mappen ”Mitt liv”.",
      scrubbed: "Du har inte behörighet att spara filen ”<file>”.",
    },
    {
      name: "stands in marks that point inwards",
      message: "Nimate dovoljenja za shranjevanje datoteke »Dragi dnevnik.md« v mapo »Moje«.",
      scrubbed: "Nimate dovoljenja za shranjevanje datoteke »<file>«.",
    },
    {
      name: "stands in Hebrew marks",
      message: "הקובץ ״יומן יקר.md״ אינו קיים.",
      scrubbed: "הקובץ ״<file>״ אינו קיים.",
    },
    {
      name: "stands in single curly marks",
      message: "충분한 공간이 없기 때문에 ‘일기.md’을(를) ‘내 삶’(으)로 이동할 수 없습니다.",
      scrubbed: "충분한 공간이 없기 때문에 ‘<file>’(으)로 이동할 수 없습니다.",
    },
    {
      name: "holds a line break",
      message: "The file “Dear\ndiary.md” doesn’t exist.",
      scrubbed: "The file “<file>” doesn’t exist.",
    },
    {
      name: "holds a word in marks that mix two languages",
      message: "Plik „Mój “dobry“ dzień.md” nie istnieje.",
      scrubbed: "Plik „<file>” nie istnieje.",
    },
    {
      name: "stands beside another that closes in another mark",
      message:
        "A(z) „Kedves naplóm.md” nem helyezhető át a kukába, mert a(z) „Életem‟ kötet nem rendelkezik kukával.",
      scrubbed: "A(z) „<file>‟ kötet nem rendelkezik kukával.",
    },
    {
      name: "is cut short inside a quoted word",
      message: "The file “My “best da...",
      scrubbed: "The file “<file>",
    },
    {
      name: "is cut short in single curly marks",
      message: "‘일기.md’을(를) ‘내 삶...",
      scrubbed: "‘<file>",
    },
    {
      name: "holds an apostrophe and follows a path",
      message:
        "file:///var/mobile/x/a.md: You don’t have permission to save the file “My dogs' diary.md” in the folder “shared”.",
      scrubbed: "file:///var/mobile/x/<file>” in the folder “<file>”.",
    },
    {
      name: "is a whole path",
      message: "The file “/var/mobile/x/Dear diary.md” doesn’t exist.",
      scrubbed: "The file “<file>",
    },
  ])("leaves nothing of a quoted name that $name", async ({ message, scrubbed }) => {
    expect(await sentValue(message)).toBe(scrubbed);
  });

  it("keeps what stands in straight quotes, as an error of the code names its own parts there", async () => {
    const message = `Cannot read property 'title' of "undefined", it’s missing`;

    expect(await sentValue(message)).toBe(message);
  });

  it("keeps the names a Cocoa message quotes out of the event message and of each cause", async () => {
    const message = "The file “Dear diary.md” doesn’t exist.";
    const sent = await send({
      type: undefined,
      message,
      exception: {
        values: [
          { type: "Error", value: "Share sheet closed" },
          {
            type: "Error",
            value: `Call to function 'FileSystem.write' has been rejected: ${message}`,
          },
        ],
      },
    });

    expect(sent?.message).toBe("The file “<file>” doesn’t exist.");
    expect(sent?.exception?.values?.map(({ value }) => value)).toEqual([
      "Share sheet closed",
      "Call to function 'FileSystem.write' has been rejected: The file “<file>” doesn’t exist.",
    ]);
  });

  it("drops the extra data", async () => {
    const sent = await send({
      type: undefined,
      message: "Export failed",
      extra: { entry: "What I am grateful for today" },
    });

    expect(sent).toEqual({ type: undefined, message: "Export failed" });
  });

  it("drops the ids of the device the native SDKs add to the contexts", async () => {
    const sent = await send({
      type: undefined,
      contexts: {
        app: { app_version: "1.0.0", device_app_hash: "5f2b" },
        device: { model: "iPhone18,3", id: "8a1c" },
      },
    });

    expect(sent?.contexts).toEqual({
      app: { app_version: "1.0.0" },
      device: { model: "iPhone18,3" },
    });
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

  // The native SDK of Android does not read `enabled`, so it must not start.
  it("is off in JavaScript and in native code, although a DSN is set", () => {
    const options = createSentryOptions({
      dsn: DSN,
      environment: "development",
      keptBreadcrumbCategories: [],
    });

    expect(options).toMatchObject({ enabled: false, enableNative: false });
  });
});
