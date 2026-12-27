import { act, render, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vite-plus/test";

import { launchAccessibility } from "#test/accessibility-session.ts";
import { alertLabels } from "#test/app-modules.tsx";
import { launchApp } from "#test/session.tsx";

const readFailure = new Error("accessibility service unavailable");

afterEach(() => {
  vi.useRealTimers();
});

/** The stand-in `AccessibilityInfo` the Package reads, loaded after a launch so it is the same instance. */
async function accessibilityInfo() {
  const { AccessibilityInfo } = await import("#test/react-native.tsx");
  return AccessibilityInfo;
}

describe("a rejected read of a system setting", () => {
  test("keeps the last known value and reaches onError as reduceTransparency", async () => {
    const app = await launchApp({ isReduceTransparencyEnabled: true });
    const info = await accessibilityInfo();
    let isReduceTransparency: boolean | undefined;
    const Probe = () => {
      isReduceTransparency = app.ui.useReduceTransparency();
      return null;
    };
    const first = await app.renderInApp(<Probe />);
    first.unmount();
    vi.spyOn(info, "isReduceTransparencyEnabled").mockRejectedValue(readFailure);

    await app.renderInApp(<Probe />);

    expect(isReduceTransparency).toBe(true);
    expect(app.errors.reported).toEqual([
      { cause: readFailure, operation: "ui.reduceTransparency.read" },
    ]);
  });

  test("reaches onError as reduceMotion", async () => {
    const app = await launchApp();
    const info = await accessibilityInfo();
    vi.spyOn(info, "isReduceMotionEnabled").mockRejectedValue(readFailure);
    const Probe = () => {
      app.ui.useReduceMotion();
      return null;
    };

    await app.renderInApp(<Probe />);

    expect(app.errors.reported).toEqual([
      { cause: readFailure, operation: "ui.reduceMotion.read" },
    ]);
  });

  test("is dropped when the UiProvider holds no onError, and the hook keeps its value and follows changes", async () => {
    const app = await launchApp({ isReduceTransparencyEnabled: true });
    const info = await accessibilityInfo();
    let isReduceTransparency: boolean | undefined;
    const Probe = () => {
      isReduceTransparency = app.ui.useReduceTransparency();
      return null;
    };
    const first = await app.renderInApp(<Probe />);
    first.unmount();
    vi.spyOn(info, "isReduceTransparencyEnabled").mockRejectedValue(readFailure);
    vi.useFakeTimers({ toFake: ["setTimeout"] });

    render(
      <app.ui.UiProvider
        haptics={app.haptics}
        glassEffect={app.glassEffect}
        symbols={app.symbols}
        router={app.router}
        headerShownContext={app.headerShownContext}
        labels={alertLabels}>
        <Probe />
      </app.ui.UiProvider>,
    );
    await act(async () => {});

    expect(() => vi.runOnlyPendingTimers()).not.toThrow();
    expect(isReduceTransparency).toBe(true);
    act(() => app.setSystemSetting("reduceTransparencyChanged", false));
    expect(isReduceTransparency).toBe(false);
  });

  test("is dropped above UiProvider, and the hook keeps its value", async () => {
    const app = await launchAccessibility({
      isReduceMotionEnabled: true,
      isReduceTransparencyEnabled: true,
    });
    const info = await accessibilityInfo();
    const first = renderHook(() => [app.useReduceMotion(), app.useReduceTransparency()]);
    await act(async () => {});
    first.unmount();
    vi.spyOn(info, "isReduceMotionEnabled").mockRejectedValue(readFailure);
    vi.spyOn(info, "isReduceTransparencyEnabled").mockRejectedValue(readFailure);
    vi.useFakeTimers({ toFake: ["setTimeout"] });

    const again = renderHook(() => [app.useReduceMotion(), app.useReduceTransparency()]);
    await act(async () => {});

    expect(() => vi.runOnlyPendingTimers()).not.toThrow();
    expect(again.result.current).toEqual([true, true]);
    act(() => {
      app.setSystemSetting("reduceMotionChanged", false);
      app.setSystemSetting("reduceTransparencyChanged", false);
    });
    expect(again.result.current).toEqual([false, false]);
  });

  test("rethrows a throw from onError itself on a later task", async () => {
    const app = await launchApp();
    const info = await accessibilityInfo();
    vi.spyOn(info, "isReduceMotionEnabled").mockRejectedValue(readFailure);
    vi.useFakeTimers({ toFake: ["setTimeout"] });
    const handlerFailure = new Error("the app's onError threw");
    const Probe = () => {
      app.ui.useReduceMotion();
      return null;
    };

    render(
      <app.ui.UiProvider
        haptics={app.haptics}
        glassEffect={app.glassEffect}
        symbols={app.symbols}
        router={app.router}
        headerShownContext={app.headerShownContext}
        labels={alertLabels}
        onError={() => {
          throw handlerFailure;
        }}>
        <Probe />
      </app.ui.UiProvider>,
    );
    await act(async () => {});

    expect(() => vi.runOnlyPendingTimers()).toThrow(handlerFailure);
  });
});

/** The second test reads what the first left behind, so the two run in this order. */
describe("a spy a test left on a stand-in", { shuffle: false }, () => {
  let info: Awaited<ReturnType<typeof accessibilityInfo>>;

  test("answers for the stand-in", async () => {
    await launchAccessibility();
    info = await accessibilityInfo();
    vi.spyOn(info, "isReduceMotionEnabled").mockResolvedValue(true);

    await expect(info.isReduceMotionEnabled()).resolves.toBe(true);
  });

  test("is gone by the next test", async () => {
    await expect(info.isReduceMotionEnabled()).resolves.toBe(false);
  });
});
