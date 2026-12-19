import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, test } from "vite-plus/test";

import { alertLabels } from "#test/app-modules.tsx";
import { launchApp } from "#test/session.tsx";

type Launch = Parameters<typeof launchApp>[0];

async function renderGlassHook(launch: Launch) {
  const app = await launchApp(launch);
  const wrapper = ({ children }: { children: ReactNode }) => (
    <app.ui.UiProvider
      haptics={app.haptics}
      glassEffect={app.glassEffect}
      symbols={app.symbols}
      router={app.router}
      headerShownContext={app.headerShownContext}
      labels={alertLabels}>
      {children}
    </app.ui.UiProvider>
  );
  const hook = renderHook(() => app.ui.useLiquidGlass(), { wrapper });
  await act(async () => {});
  return { app, hook };
}

describe("useLiquidGlass", () => {
  test("throws an error that names it and UiProvider when called outside the provider", async () => {
    const { ui } = await launchApp();

    expect(() => renderHook(() => ui.useLiquidGlass())).toThrow(
      /useLiquidGlass is used outside UiProvider/,
    );
  });

  test("is true while both glass gates hold and Reduce Transparency is off", async () => {
    const { hook } = await renderGlassHook({});

    expect(hook.result.current).toBe(true);
  });

  test.each([
    ["the API gate is false", { isApiAvailable: false }],
    ["the component gate is false", { isComponentAvailable: false }],
    ["Reduce Transparency is on", { isReduceTransparencyEnabled: true }],
  ] as const)("is false when %s", async (_case, launch) => {
    const { hook } = await renderGlassHook(launch);

    expect(hook.result.current).toBe(false);
  });

  test("follows Reduce Transparency while mounted", async () => {
    const { app, hook } = await renderGlassHook({});

    act(() => {
      app.setSystemSetting("reduceTransparencyChanged", true);
    });

    expect(hook.result.current).toBe(false);
  });

  test("reads the gates once, when the provider mounts", async () => {
    const app = await launchApp();
    let reads = 0;
    const glassEffect = {
      ...app.glassEffect,
      isLiquidGlassAvailable: () => {
        reads += 1;
        return true;
      },
    };
    const wrapper = ({ children }: { children: ReactNode }) => (
      <app.ui.UiProvider
        haptics={app.haptics}
        glassEffect={glassEffect}
        symbols={app.symbols}
        router={app.router}
        headerShownContext={app.headerShownContext}
        labels={alertLabels}>
        {children}
      </app.ui.UiProvider>
    );
    const hook = renderHook(() => app.ui.useLiquidGlass(), { wrapper });
    await act(async () => {});

    hook.rerender();

    expect(reads).toBe(1);
  });
});
