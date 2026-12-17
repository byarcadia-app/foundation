import { describe, expect, test, vi } from "vite-plus/test";

import { createFakeErrors } from "#test/app-modules.tsx";
import { launchApp } from "#test/session.tsx";

/** Lets the promise `Linking.openURL` returned settle. */
const settle = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

describe("appVersion", () => {
  test("reads the version and the build from the app's expo-application", async () => {
    const { ui } = await launchApp();

    expect(ui.appVersion({ nativeApplicationVersion: "1.4", nativeBuildVersion: "37" })).toEqual({
      version: "1.4",
      build: "37",
    });
  });

  test("answers 1.0 (1) where the platform has neither, as on web", async () => {
    const { ui } = await launchApp();

    expect(ui.appVersion({ nativeApplicationVersion: null, nativeBuildVersion: null })).toEqual({
      version: "1.0",
      build: "1",
    });
  });
});

describe("the App Store links", () => {
  test("reviewUrl opens the App Store's review page of the app", async () => {
    const { ui } = await launchApp();

    expect(ui.reviewUrl("6740000000")).toBe(
      "itms-apps://apps.apple.com/app/id6740000000?action=write-review",
    );
  });

  test("storeUrl is the App Store page of the app", async () => {
    const { ui } = await launchApp();

    expect(ui.storeUrl("6740000000")).toBe("https://apps.apple.com/app/id6740000000");
  });
});

describe("supportMailUrl", () => {
  test("writes to the address, with the subject and a body that names the version and build", async () => {
    const { ui } = await launchApp();

    const url = ui.supportMailUrl({
      address: "help@example.com",
      subject: "Help & feedback",
      body: (version) => `Version ${version}\n\n`,
      version: { version: "1.4", build: "37" },
    });

    expect(url).toBe(
      "mailto:help@example.com?subject=Help%20%26%20feedback&body=Version%201.4%20(37)%0A%0A",
    );
  });
});

describe("openMail", () => {
  test("opens the mail and tells onUnavailable nothing", async () => {
    const app = await launchApp();
    const onUnavailable = vi.fn();

    await app.ui.openMail("mailto:help@example.com", { onUnavailable });

    expect(app.openedUrls).toEqual(["mailto:help@example.com"]);
    expect(onUnavailable).not.toHaveBeenCalled();
  });

  test("tells onUnavailable when no mail account answers, and resolves", async () => {
    const app = await launchApp();
    app.setCanOpenUrls(false);
    const onUnavailable = vi.fn();

    await expect(
      app.ui.openMail("mailto:help@example.com", { onUnavailable }),
    ).resolves.toBeUndefined();

    expect(onUnavailable).toHaveBeenCalledOnce();
  });

  test("reports a throw from onUnavailable to onError as unavailable, and resolves", async () => {
    const app = await launchApp();
    app.setCanOpenUrls(false);
    const failure = new Error("the app's alert failed");

    await app.ui.openMail("mailto:help@example.com", {
      onUnavailable: () => {
        throw failure;
      },
      onError: app.errors.onError,
    });

    expect(app.errors.reported).toEqual([
      { cause: failure, operation: "ui.openMail.onUnavailable" },
    ]);
  });

  test("rethrows a throw from onUnavailable on a later task without onError", async () => {
    const app = await launchApp();
    app.setCanOpenUrls(false);
    const failure = new Error("the app's alert failed");
    vi.useFakeTimers({ toFake: ["setTimeout"] });

    try {
      await expect(
        app.ui.openMail("mailto:help@example.com", {
          onUnavailable: () => {
            throw failure;
          },
        }),
      ).resolves.toBeUndefined();
      expect(() => vi.runOnlyPendingTimers()).toThrow(failure);
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("openOutside", () => {
  test("opens the page", async () => {
    const app = await launchApp();

    app.ui.openOutside("https://example.com/privacy");

    expect(app.openedUrls).toEqual(["https://example.com/privacy"]);
  });

  test("reports a page iOS cannot open to onError as openOutside", async () => {
    const app = await launchApp();
    app.setCanOpenUrls(false);
    const errors = createFakeErrors();

    app.ui.openOutside("itms-apps://apps.apple.com/app/id1", errors.onError);
    await settle();

    expect(errors.reported).toEqual([
      {
        cause: new Error("Unable to open URL: itms-apps://apps.apple.com/app/id1"),
        operation: "ui.openOutside.open",
      },
    ]);
  });

  test("drops a page iOS cannot open without onError, since a rethrow would end the app", async () => {
    const app = await launchApp();
    app.setCanOpenUrls(false);
    vi.useFakeTimers({ toFake: ["setTimeout"] });

    try {
      app.ui.openOutside("https://example.com/privacy");
      await Promise.resolve();
      await Promise.resolve();

      expect(vi.getTimerCount()).toBe(0);
    } finally {
      vi.useRealTimers();
    }
  });

  test("rethrows a throw from onError itself on a later task", async () => {
    const app = await launchApp();
    app.setCanOpenUrls(false);
    const handlerFailure = new Error("onError failed");
    vi.useFakeTimers({ toFake: ["setTimeout"] });

    try {
      app.ui.openOutside("https://example.com/privacy", () => {
        throw handlerFailure;
      });
      await Promise.resolve();
      await Promise.resolve();

      expect(() => vi.runOnlyPendingTimers()).toThrow(handlerFailure);
    } finally {
      vi.useRealTimers();
    }
  });
});
