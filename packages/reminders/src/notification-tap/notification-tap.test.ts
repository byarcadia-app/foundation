import { act, renderHook } from "@testing-library/react";
import { describe, expect, expectTypeOf, it, vi } from "vite-plus/test";

import { createNotificationTap } from "#src/index.ts";
import type { RemindersOnError } from "#src/index.ts";
import { TRIAL_HREF } from "#test/app-trial-notice.ts";
import type { ExpoNotifications } from "#test/expo-notifications.ts";
import { createFakeTapNotifications, tapResponse } from "#test/fake-tap-notifications.ts";

/** An app's tap handling over a fake expo-notifications; `events` is what happened, in order. */
function createAppNotificationTap({ isGateOpen = true }: { isGateOpen?: boolean } = {}) {
  const notifications = createFakeTapNotifications();
  const events: string[] = [];
  const state = { isGateOpen };
  const originalClear = notifications.clearLastNotificationResponse;
  notifications.clearLastNotificationResponse = () => {
    events.push("clear");
    originalClear();
  };

  const useNotificationTap = createNotificationTap({
    notifications,
    href: TRIAL_HREF,
    isGateOpen: () => state.isGateOpen,
    navigate: (href) => events.push(`navigate ${href}`),
    onTap: (identifier) => events.push(`tap ${identifier}`),
  });
  return { notifications, events, state, useNotificationTap };
}

/** What an app writes at its root, over expo-notifications' own declarations. */
function createExpoNotificationTap(notifications: ExpoNotifications) {
  return createNotificationTap({
    notifications,
    href: TRIAL_HREF,
    isGateOpen: () => true,
    navigate: () => undefined,
  });
}

const trialTap = (date = 1) =>
  tapResponse("reminder:trial-end", { date, data: { url: TRIAL_HREF } });

describe("useNotificationTap", () => {
  it("reports the tap, clears the response, then navigates to the href", () => {
    const { notifications, events, useNotificationTap } = createAppNotificationTap();
    renderHook(() => useNotificationTap());

    act(() => {
      notifications.tap(trialTap());
    });

    expect(events).toEqual(["tap reminder:trial-end", "clear", `navigate ${TRIAL_HREF}`]);
  });

  it("does nothing while no one has tapped", () => {
    const { events, useNotificationTap } = createAppNotificationTap();

    renderHook(() => useNotificationTap());

    expect(events).toEqual([]);
  });

  it("counts a tap once per identifier and date, across a rerender and a remount", () => {
    const { notifications, events, useNotificationTap } = createAppNotificationTap({
      isGateOpen: false,
    });
    const first = renderHook(() => useNotificationTap());
    act(() => {
      notifications.tap(trialTap(5));
    });

    first.rerender();
    first.unmount();
    renderHook(() => useNotificationTap());

    expect(events).toEqual(["tap reminder:trial-end"]);
  });

  it("counts the same notification delivered at another date, and another notification at the same date", () => {
    const { notifications, events, useNotificationTap } = createAppNotificationTap();
    renderHook(() => useNotificationTap());

    act(() => {
      notifications.tap(tapResponse("reminder:rhythm-0", { date: 1 }));
    });
    act(() => {
      notifications.tap(tapResponse("reminder:rhythm-0", { date: 2 }));
    });
    act(() => {
      notifications.tap(tapResponse("reminder:rhythm-1", { date: 2 }));
    });

    expect(events).toEqual([
      "tap reminder:rhythm-0",
      "tap reminder:rhythm-0",
      "tap reminder:rhythm-1",
    ]);
  });

  it("counts a tap whose address is not the app's, and does not navigate", () => {
    const { notifications, events, useNotificationTap } = createAppNotificationTap();
    renderHook(() => useNotificationTap());

    act(() => {
      notifications.tap(tapResponse("reminder:rhythm-0"));
    });

    expect(events).toEqual(["tap reminder:rhythm-0"]);
  });

  it("counts a tap on a dated reminder as on the rhythm's, and opens the href its data carries", () => {
    const { notifications, events, useNotificationTap } = createAppNotificationTap();
    renderHook(() => useNotificationTap());

    act(() => {
      notifications.tap(tapResponse("reminder:dated-0"));
    });
    act(() => {
      notifications.tap(tapResponse("reminder:dated-1", { data: { url: TRIAL_HREF } }));
    });

    expect(events).toEqual([
      "tap reminder:dated-0",
      "tap reminder:dated-1",
      "clear",
      `navigate ${TRIAL_HREF}`,
    ]);
  });

  it("ignores an action that is not the default one: no count, no navigation", () => {
    const { notifications, events, useNotificationTap } = createAppNotificationTap();
    renderHook(() => useNotificationTap());

    act(() => {
      notifications.tap(
        tapResponse("reminder:trial-end", {
          data: { url: TRIAL_HREF },
          actionIdentifier: "snooze",
        }),
      );
    });

    expect(events).toEqual([]);
  });

  it.each([
    ["another route", "/(app)/(tabs)/journal"],
    ["an address outside the app", "https://example.com/phish"],
    ["a prefix of the href", "/(app)/(tabs)"],
    ["no string", 42],
  ])("never follows %s in data.url", (_, url) => {
    const { notifications, events, useNotificationTap } = createAppNotificationTap();
    renderHook(() => useNotificationTap());

    act(() => {
      notifications.tap(tapResponse("reminder:trial-end", { data: { url } }));
    });

    expect(events).toEqual(["tap reminder:trial-end"]);
  });

  it("navigates nothing before the gate opens, and leaves the response for a later mount", () => {
    const { notifications, events, state, useNotificationTap } = createAppNotificationTap({
      isGateOpen: false,
    });
    const first = renderHook(() => useNotificationTap());
    act(() => {
      notifications.tap(trialTap());
    });
    expect(events).toEqual(["tap reminder:trial-end"]);

    state.isGateOpen = true;
    first.unmount();
    renderHook(() => useNotificationTap());

    expect(events).toEqual(["tap reminder:trial-end", "clear", `navigate ${TRIAL_HREF}`]);
  });

  it("navigates once: the cleared response does not open the href again on a remount", () => {
    const { notifications, events, useNotificationTap } = createAppNotificationTap();
    const first = renderHook(() => useNotificationTap());
    act(() => {
      notifications.tap(trialTap());
    });

    first.unmount();
    renderHook(() => useNotificationTap());

    expect(events.filter((event) => event.startsWith("navigate"))).toHaveLength(1);
  });

  it("reports nothing when the app gives no onTap", () => {
    const notifications = createFakeTapNotifications();
    const navigated: string[] = [];
    const useNotificationTap = createNotificationTap({
      notifications,
      href: TRIAL_HREF,
      isGateOpen: () => true,
      navigate: (href) => navigated.push(href),
    });
    renderHook(() => useNotificationTap());

    act(() => {
      notifications.tap(trialTap());
    });

    expect(navigated).toEqual([TRIAL_HREF]);
  });

  describe("an onTap that throws", () => {
    const appBug = new Error("tracking broke");

    function tapWithThrowingOnTap(onError?: RemindersOnError) {
      const notifications = createFakeTapNotifications();
      const navigated: string[] = [];
      const useNotificationTap = createNotificationTap({
        notifications,
        href: TRIAL_HREF,
        isGateOpen: () => true,
        navigate: (href) => navigated.push(href),
        onTap: () => {
          throw appBug;
        },
        ...(onError === undefined ? {} : { onError }),
      });
      renderHook(() => useNotificationTap());
      return { notifications, navigated };
    }

    it("reaches onError as a tap, and the tap still opens the href", () => {
      const onError = vi.fn();
      const { notifications, navigated } = tapWithThrowingOnTap(onError);

      expect(() => {
        act(() => {
          notifications.tap(trialTap());
        });
      }).not.toThrow();

      expect(onError).toHaveBeenCalledWith(appBug, { operation: "tap" });
      expect(navigated).toEqual([TRIAL_HREF]);
    });

    it("is rethrown on a later task with no onError, and the tap still opens the href", () => {
      vi.useFakeTimers({ toFake: ["setTimeout"] });
      const { notifications, navigated } = tapWithThrowingOnTap();

      expect(() => {
        act(() => {
          notifications.tap(trialTap());
        });
      }).not.toThrow();

      expect(navigated).toEqual([TRIAL_HREF]);
      expect(() => vi.runOnlyPendingTimers()).toThrow(appBug);
      vi.useRealTimers();
    });

    it("is rethrown on a later task when onError throws too", () => {
      vi.useFakeTimers({ toFake: ["setTimeout"] });
      const reporterBug = new Error("reporter broke");
      const { notifications, navigated } = tapWithThrowingOnTap(() => {
        throw reporterBug;
      });

      expect(() => {
        act(() => {
          notifications.tap(trialTap());
        });
      }).not.toThrow();

      expect(navigated).toEqual([TRIAL_HREF]);
      expect(() => vi.runOnlyPendingTimers()).toThrow(reporterBug);
      vi.useRealTimers();
    });
  });

  it("takes expo-notifications' module whole", () => {
    expectTypeOf(createExpoNotificationTap).parameter(0).toEqualTypeOf<ExpoNotifications>();
  });

  it("takes the href as the literal the app's router types, and hands it back to navigate", () => {
    const useNotificationTap = createNotificationTap({
      notifications: createFakeTapNotifications(),
      href: "/(app)/(tabs)/settings",
      isGateOpen: () => true,
      navigate: (href) => {
        expectTypeOf(href).toEqualTypeOf<"/(app)/(tabs)/settings">();
      },
    });

    expectTypeOf(useNotificationTap).toEqualTypeOf<() => void>();
  });
});
