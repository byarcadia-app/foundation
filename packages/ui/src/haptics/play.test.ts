import { describe, expect, it, vi } from "vite-plus/test";

import type { HapticsOperation } from "#src/index.ts";
import { appHaptics, settle } from "#test/app-haptics.ts";

describe("a haptic", () => {
  it.each([
    ["light", "impact:light"],
    ["medium", "impact:medium"],
    ["heavy", "impact:heavy"],
    ["success", "notification:success"],
    ["warning", "notification:warning"],
    ["error", "notification:error"],
    ["selection", "selection"],
  ] as const)("%s plays %s while the switch is on", async (call, feedback) => {
    const app = appHaptics();

    app[call]();
    await settle();

    expect(app.device.played).toEqual([feedback]);
  });

  it("plays nothing while the switch is off", async () => {
    const app = appHaptics({ isEnabled: false });

    app.light();
    app.medium();
    app.heavy();
    app.success();
    app.warning();
    app.error();
    app.selection();
    await settle();

    expect(app.device.played).toEqual([]);
  });

  it("reads the switch at each call, so a flip reaches the next haptic", async () => {
    const app = appHaptics();

    app.selection();
    app.setEnabled(false);
    app.selection();
    app.setEnabled(true);
    app.success();
    await settle();

    expect(app.device.played).toEqual(["selection", "notification:success"]);
  });

  it("without onError, drops a call that rejects, as one does on a build without the module", async () => {
    const app = appHaptics();
    app.device.failure = new Error("The method or property Haptic.impactAsync is not available");
    let unhandled = 0;
    const record = () => {
      unhandled += 1;
    };

    process.on("unhandledRejection", record);
    try {
      app.light();
      app.success();
      app.selection();
      await settle();
    } finally {
      process.off("unhandledRejection", record);
    }

    expect(unhandled).toBe(0);
  });

  it("hands each rejected call and its cause to the app's onError", async () => {
    const reported: { cause: unknown; operation: HapticsOperation }[] = [];
    const app = appHaptics({
      onError: (cause, { operation }) => {
        reported.push({ cause, operation });
      },
    });
    const failure = new Error("The method or property Haptic.impactAsync is not available");
    app.device.failure = failure;

    app.light();
    app.selection();
    await settle();

    expect(reported).toEqual([
      { operation: "ui.haptics.light", cause: failure },
      { operation: "ui.haptics.selection", cause: failure },
    ]);
  });

  it("rethrows a throw from the app's onError on a later task, not as an unhandled rejection", async () => {
    const reporterBug = new Error("the reporter is gone");
    const app = appHaptics({
      onError: () => {
        throw reporterBug;
      },
    });
    app.device.failure = new Error("The method or property Haptic.selectionAsync is not available");
    vi.useFakeTimers({ toFake: ["setTimeout"] });

    try {
      app.selection();
      // `settle` waits on a timer, which this test fakes.
      await new Promise((resolve) => setImmediate(resolve));

      expect(() => vi.runOnlyPendingTimers()).toThrow(reporterBug);
    } finally {
      vi.useRealTimers();
    }
  });

  it("lets a throw from the app's read of its switch reach the caller, and plays nothing", async () => {
    const app = appHaptics({
      readSwitch: () => {
        throw new Error("storage is gone");
      },
    });

    expect(() => {
      app.selection();
    }).toThrow("storage is gone");
    await settle();

    expect(app.device.played).toEqual([]);
  });
});
