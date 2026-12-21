import { act, render } from "@testing-library/react";
import { afterEach, describe, expect, expectTypeOf, test, vi } from "vite-plus/test";

import type { UiOperation, useGuardedWrite } from "#src/index.ts";
import { alertLabels } from "#test/app-modules.tsx";
import { launchApp } from "#test/session.tsx";

const notice = { title: "Could not save", message: "Try again" };

/** Renders a probe that hands the guard its write, and returns the guard. */
async function renderGuard() {
  const app = await launchApp();
  let guard: ReturnType<typeof app.ui.useGuardedWrite<"entry.save">> | undefined;
  const Probe = () => {
    guard = app.ui.useGuardedWrite<"entry.save">("entry.save", notice);
    return null;
  };
  await app.renderInApp(<Probe />);
  const run = (write: () => Promise<void>) => act(async () => guard?.(write));
  return { app, run };
}

afterEach(() => {
  vi.useRealTimers();
});

describe("useGuardedWrite", () => {
  test("runs the write, and reports and shows nothing when it succeeds", async () => {
    const { app, run } = await renderGuard();
    const write = vi.fn(() => Promise.resolve());

    await run(write);

    expect(write).toHaveBeenCalledOnce();
    expect(app.errors.reported).toEqual([]);
    expect(app.shownAlerts).toEqual([]);
  });

  test("does nothing for a second call while one is in flight", async () => {
    const { run } = await renderGuard();
    const finishers: (() => void)[] = [];
    const first = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          finishers.push(resolve);
        }),
    );
    const second = vi.fn(() => Promise.resolve());

    const pending = run(first);
    await run(second);
    finishers[0]?.();
    await pending;

    expect(first).toHaveBeenCalledOnce();
    expect(second).not.toHaveBeenCalled();
  });

  test("lets the next call run once the write settles", async () => {
    const { run } = await renderGuard();
    const next = vi.fn(() => Promise.resolve());

    await run(() => Promise.resolve());
    await run(next);

    expect(next).toHaveBeenCalledOnce();
  });

  test("calls onError with the cause and the operation, and shows the notice, when the write fails", async () => {
    const { app, run } = await renderGuard();
    const cause = new Error("disk full");

    await run(() => Promise.reject(cause));

    expect(app.errors.reported).toEqual([{ cause, operation: "entry.save" }]);
    expect(app.shownAlerts).toMatchObject([
      { title: "Could not save", message: "Try again", buttons: [{ text: "Done" }] },
    ]);
  });

  test("lets the next call retry after a failure", async () => {
    const { run } = await renderGuard();
    const retry = vi.fn(() => Promise.resolve());

    await run(() => Promise.reject(new Error("disk full")));
    await run(retry);

    expect(retry).toHaveBeenCalledOnce();
  });

  test("shows the notice when the app passes no onError", async () => {
    const { ui, shownAlerts, glassEffect, symbols, haptics, router, headerShownContext } =
      await launchApp();
    let guard: ReturnType<typeof ui.useGuardedWrite<"entry.save">> | undefined;
    const Probe = () => {
      guard = ui.useGuardedWrite<"entry.save">("entry.save", notice);
      return null;
    };
    render(
      <ui.UiProvider
        haptics={haptics}
        glassEffect={glassEffect}
        symbols={symbols}
        router={router}
        headerShownContext={headerShownContext}
        labels={alertLabels}>
        <Probe />
      </ui.UiProvider>,
    );

    await act(async () => guard?.(() => Promise.reject(new Error("disk full"))));

    expect(shownAlerts).toHaveLength(1);
  });

  test("shows the notice and settles when onError throws, and rethrows its error on a later task", async () => {
    const { ui, shownAlerts, glassEffect, symbols, haptics, router, headerShownContext } =
      await launchApp();
    const reporterBug = new Error("the reporter is down");
    let guard: ReturnType<typeof ui.useGuardedWrite<"entry.save">> | undefined;
    const Probe = () => {
      guard = ui.useGuardedWrite<"entry.save">("entry.save", notice);
      return null;
    };
    render(
      <ui.UiProvider
        haptics={haptics}
        glassEffect={glassEffect}
        symbols={symbols}
        router={router}
        headerShownContext={headerShownContext}
        labels={alertLabels}
        onError={() => {
          throw reporterBug;
        }}>
        <Probe />
      </ui.UiProvider>,
    );
    vi.useFakeTimers({ toFake: ["setTimeout"] });
    const retry = vi.fn(() => Promise.resolve());

    await act(async () => guard?.(() => Promise.reject(new Error("disk full"))));
    await act(async () => guard?.(retry));

    expect(shownAlerts).toHaveLength(1);
    expect(retry).toHaveBeenCalledOnce();
    expect(() => vi.runOnlyPendingTimers()).toThrow(reporterBug);
  });
});

/** An app's union, as it types `createErrorReporter<Operation>()`. */
type AppOperation = "entry.save" | UiOperation;

/** A call, not `toBeCallableWith`: only a call falls back to the `never` default. */
const callNamingNoUnion = (guarded: typeof useGuardedWrite) =>
  // @ts-expect-error no union is named, so no tag fits
  guarded("entry.save", notice);

describe("useGuardedWrite's operation", () => {
  test("takes a tag of the union the app names", () => {
    expectTypeOf<typeof useGuardedWrite<AppOperation>>().toBeCallableWith("entry.save", notice);
    expectTypeOf<typeof useGuardedWrite<AppOperation>>().parameter(0).toEqualTypeOf<AppOperation>();
  });

  test("refuses a tag outside that union", () => {
    expectTypeOf<typeof useGuardedWrite<AppOperation>>()
      // @ts-expect-error "recording.delete" is not in AppOperation
      .toBeCallableWith("recording.delete", notice);
  });

  test("refuses every tag when the call names no union", () => {
    expectTypeOf(callNamingNoUnion).toBeFunction();
  });
});
