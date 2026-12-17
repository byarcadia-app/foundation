import { act, cleanup, screen } from "@testing-library/react";
import { useState } from "react";
import type { ReactNode } from "react";
import { describe, expect, expectTypeOf, test, vi } from "vite-plus/test";

import { launchApp } from "#test/session.tsx";

import type { ScreenPadding, ScrollHeaderProps } from "./index.ts";

type App = Awaited<ReturnType<typeof launchApp>>;
type Launch = Parameters<typeof launchApp>[0];

const band = (): Element => screen.getByTestId("scroll-header-band");
const title = (): Element => screen.getByTestId("scroll-header-title");
const scrollView = (): Element => screen.getByTestId("scroll-view");

/** A tappable title whose app callback throws `failure` on each crossing. */
const throwingArrival = (failure: Error) => ({
  title: "Warsaw",
  onTitlePress: () => {},
  onTitleArrivedChange: () => {
    throw failure;
  },
});

type HeaderProps = Omit<ScrollHeaderProps, "children">;

/**
 * A floating screen whose header is a `ScrollHeader` over a plain gear, rendered in the app. The
 * screen holds the header's props in state, which `setHeader` replaces as a screen's render would.
 */
async function renderHeader(
  props: HeaderProps = { title: "Kraków" },
  launch: Launch = {},
  padding: ScreenPadding = "standalone",
): Promise<App & { setHeader: (next: HeaderProps) => void }> {
  const app = await launchApp(launch);
  let replaceProps: ((next: HeaderProps) => void) | undefined;

  function Screen(): ReactNode {
    const [headerProps, setHeaderProps] = useState(props);
    replaceProps = setHeaderProps;
    return (
      <app.ui.ScreenLayout
        padding={padding}
        headerMode="floating"
        header={
          <app.ui.ScrollHeader {...headerProps}>
            <app.ui.IconButton icon="gearshape" variant="plain" accessibilityLabel="Settings" />
          </app.ui.ScrollHeader>
        }>
        <span />
      </app.ui.ScreenLayout>
    );
  }

  await app.renderInApp(<Screen />);
  return Object.assign(app, {
    setHeader: (next: HeaderProps) => {
      act(() => {
        replaceProps?.(next);
      });
    },
  });
}

describe("ScrollHeader's band", () => {
  test("is clear at rest and reaches full opacity over the first 24 pt of scroll", async () => {
    const app = await renderHeader();

    expect(app.styleOf(band()).opacity).toBe(0);

    app.scrollContent(scrollView(), 12);

    expect(app.styleOf(band()).opacity).toBe(0.5);

    app.scrollContent(scrollView(), 24);

    expect(app.styleOf(band()).opacity).toBe(1);

    app.scrollContent(scrollView(), 400);

    expect(app.styleOf(band()).opacity).toBe(1);
  });

  test("fades a static blur of intensity 24, tinted with the scheme Uniwind paints", async () => {
    const app = await renderHeader(undefined, { theme: "dark" });

    app.scrollContent(scrollView(), 12);
    app.scrollContent(scrollView(), 24);

    expect(app.blur.rendered.length).toBeGreaterThan(0);
    for (const props of app.blur.rendered) {
      expect(props).toMatchObject({ intensity: 24, tint: "dark" });
    }
  });

  test("takes the light tint under a light theme", async () => {
    const app = await renderHeader(undefined, { theme: "light" });

    expect(app.blur.rendered.at(-1)?.tint).toBe("light");
  });

  test("ends in a hairline, and takes no touch", async () => {
    await renderHeader();

    expect(screen.getByTestId("scroll-header-hairline").className).toBe(
      "absolute inset-x-0 bottom-0 h-px bg-border",
    );
    expect(band().getAttribute("data-pointer-events")).toBe("none");
  });

  test("climbs out of the top inset to reach the top of the screen", async () => {
    const app = await renderHeader(undefined, { insets: { top: 59 } });

    expect(app.styleOf(band())).toMatchObject({ position: "absolute", top: -59, bottom: 0 });
  });

  test("climbs nothing in a sheet, whose header takes no inset", async () => {
    const app = await renderHeader(undefined, { insets: { top: 59 } }, "sheet");

    expect(app.styleOf(band()).top).toBeCloseTo(0);
  });

  test("is a solid background under Reduce Transparency, and follows the setting live", async () => {
    const app = await renderHeader(undefined, { isReduceTransparencyEnabled: true });

    expect(screen.queryByTestId("blur-view")).toBeNull();
    expect(screen.getByTestId("scroll-header-solid").className).toBe("flex-1 bg-background");

    act(() => {
      app.setSystemSetting("reduceTransparencyChanged", false);
    });

    expect(screen.getByTestId("blur-view")).toBeDefined();
    expect(screen.queryByTestId("scroll-header-solid")).toBeNull();
  });

  test("renders the row it holds", async () => {
    await renderHeader();

    expect(screen.getByRole("button", { name: "Settings" })).toBeDefined();
  });
});

describe("ScrollHeader's title", () => {
  test("arrives over 56 pt of scroll, rising 8 pt", async () => {
    const app = await renderHeader();

    expect(app.styleOf(title())).toMatchObject({ opacity: 0, transform: [{ translateY: 8 }] });

    app.scrollContent(scrollView(), 28);

    expect(app.styleOf(title())).toMatchObject({ opacity: 0.5, transform: [{ translateY: 4 }] });

    app.scrollContent(scrollView(), 56);

    expect(app.styleOf(title())).toMatchObject({ opacity: 1, transform: [{ translateY: 0 }] });
  });

  test("keeps the fade and drops the rise under Reduce Motion", async () => {
    const app = await renderHeader();

    act(() => {
      app.setSystemSetting("reduceMotionChanged", true);
    });
    app.scrollContent(scrollView(), 14);

    expect(app.styleOf(title())).toMatchObject({ opacity: 0.25, transform: [{ translateY: 0 }] });
  });

  test("starts arriving at titleArrivalOffset and arrives over the 56 pt after it", async () => {
    const app = await renderHeader({ title: "About", titleArrivalOffset: 100 });

    app.scrollContent(scrollView(), 60);

    expect(app.styleOf(title())).toMatchObject({ opacity: 0, transform: [{ translateY: 8 }] });

    app.scrollContent(scrollView(), 128);

    expect(app.styleOf(title())).toMatchObject({ opacity: 0.5, transform: [{ translateY: 4 }] });

    app.scrollContent(scrollView(), 156);

    expect(app.styleOf(title())).toMatchObject({ opacity: 1, transform: [{ translateY: 0 }] });
  });

  test("leaves the band's 24 pt fade to the scroll alone, whatever titleArrivalOffset is", async () => {
    const app = await renderHeader({ title: "About", titleArrivalOffset: 100 });

    app.scrollContent(scrollView(), 12);

    expect(app.styleOf(band()).opacity).toBe(0.5);

    app.scrollContent(scrollView(), 24);

    expect(app.styleOf(band()).opacity).toBe(1);
  });

  test("takes a tap and VoiceOver reads it from 28 pt past titleArrivalOffset", async () => {
    const app = await renderHeader({
      title: "About",
      titleArrivalOffset: 100,
      onTitlePress: () => {},
    });

    app.scrollContent(scrollView(), 127);

    expect(title().getAttribute("data-pointer-events")).toBe("none");
    expect(title().getAttribute("aria-hidden")).toBe("true");

    app.scrollContent(scrollView(), 128);

    expect(title().getAttribute("data-pointer-events")).toBe("box-none");
    expect(title().getAttribute("aria-hidden")).toBe("false");
  });

  test.each([-1, Number.NaN, Number.POSITIVE_INFINITY])(
    "throws on a titleArrivalOffset of %s, which no measure gives",
    async (titleArrivalOffset) => {
      await expect(renderHeader({ title: "About", titleArrivalOffset })).rejects.toThrow(
        `ScrollHeader's titleArrivalOffset is ${String(titleArrivalOffset)}`,
      );
    },
  );

  test("is HeroUI's body-sm in muted and semibold, one line, 60 pt clear of each edge", async () => {
    await renderHeader();

    const label = screen.getByText("Kraków");
    expect(label.dataset).toMatchObject({
      type: "body-sm",
      color: "muted",
      weight: "semibold",
      numberOfLines: "1",
    });
    expect(title().className).toContain("inset-x-15");
  });

  test("grows with Dynamic Type up to 1.3 times, as an iOS inline navigation title", async () => {
    await renderHeader({ title: "Kraków", onTitlePress: () => {} });

    expect(screen.getByText("Kraków").dataset.maxFontSizeMultiplier).toBe("1.3");
  });

  test("as text is a heading once it has arrived, as a navigation title is", async () => {
    const app = await renderHeader({ title: "About" });

    expect(screen.queryByRole("heading")).toBeNull();

    app.scrollContent(scrollView(), 28);

    expect(screen.getByRole("heading", { name: "About" })).toBeDefined();
  });

  test("as a button is no heading", async () => {
    await renderHeader({ title: "Warsaw", onTitlePress: () => {} });

    expect(screen.queryByRole("heading")).toBeNull();
    expect(screen.getByText("Warsaw").closest("button")).not.toBeNull();
  });

  test("takes no tap and is hidden from VoiceOver until 28 pt of scroll, and again below it", async () => {
    const app = await renderHeader({ title: "Kraków", onTitlePress: () => {} });

    expect(title().getAttribute("data-pointer-events")).toBe("none");
    expect(title().getAttribute("aria-hidden")).toBe("true");

    app.scrollContent(scrollView(), 27);

    expect(title().getAttribute("data-pointer-events")).toBe("none");

    app.scrollContent(scrollView(), 28);

    expect(title().getAttribute("data-pointer-events")).toBe("box-none");
    expect(title().getAttribute("aria-hidden")).toBe("false");

    app.scrollContent(scrollView(), 10);

    expect(title().getAttribute("data-pointer-events")).toBe("none");
    expect(title().getAttribute("aria-hidden")).toBe("true");
  });

  test("with onTitlePress is a button that plays a light haptic before the app's press", async () => {
    const order: string[] = [];
    const app = await renderHeader({
      title: "Kraków",
      onTitlePress: () => {
        order.push(`press after ${app.haptics.played.join(",")}`);
      },
    });

    act(() => {
      screen.getByText("Kraków").closest("button")?.click();
    });

    expect(order).toEqual(["press after light"]);
  });

  test("puts titleTestID on the title button, and on the text without onTitlePress", async () => {
    await renderHeader({ title: "Kraków", titleTestID: "a.title", onTitlePress: () => {} });
    expect(screen.getByTestId("a.title").tagName).toBe("BUTTON");
    cleanup();

    await renderHeader({ title: "Kraków", titleTestID: "b.title" });
    expect(screen.getByTestId("b.title").tagName).toBe("SPAN");
  });

  test("without onTitlePress is text, not a button", async () => {
    await renderHeader({ title: "Kraków" });

    expect(screen.getByText("Kraków").closest("button")).toBeNull();
  });

  test("renders nothing without a title", async () => {
    await renderHeader({});

    expect(screen.queryByTestId("scroll-header-title")).toBeNull();
  });

  test("takes onTitlePress, its label and its arrival only beside a title", () => {
    expectTypeOf<{
      title: string;
      titleAccessibilityLabel: string;
      titleTestID: string;
      onTitlePress: () => void;
      onTitleArrivedChange: (hasArrived: boolean) => void;
      titleArrivalOffset: number;
    }>().toExtend<ScrollHeaderProps>();
    expectTypeOf<{ onTitlePress: () => void }>().not.toExtend<ScrollHeaderProps>();
    expectTypeOf<{ titleArrivalOffset: number }>().not.toExtend<ScrollHeaderProps>();
    expectTypeOf<{ titleAccessibilityLabel: string }>().not.toExtend<ScrollHeaderProps>();
    expectTypeOf<{ titleTestID: string }>().not.toExtend<ScrollHeaderProps>();
    expectTypeOf<{
      onTitleArrivedChange: (hasArrived: boolean) => void;
    }>().not.toExtend<ScrollHeaderProps>();
  });

  test("as a button reads to VoiceOver as the app labels it", async () => {
    const app = await renderHeader({
      title: "Warsaw",
      titleAccessibilityLabel: "My location, Warsaw, change place",
      onTitlePress: () => {},
    });
    app.scrollContent(scrollView(), 28);

    expect(
      screen.getByRole("button", { name: "My location, Warsaw, change place" }).textContent,
    ).toBe("Warsaw");
  });

  test("as text reads to VoiceOver as the app labels it", async () => {
    await renderHeader({ title: "Warsaw", titleAccessibilityLabel: "My location, Warsaw" });

    expect(screen.getByText("Warsaw").getAttribute("aria-label")).toBe("My location, Warsaw");
  });

  test("tells the app each time it takes over at 28 pt and each time it gives back", async () => {
    const told: boolean[] = [];
    const app = await renderHeader({
      title: "Warsaw",
      onTitleArrivedChange: (hasArrived) => {
        told.push(hasArrived);
      },
    });

    expect(told).toEqual([]);

    app.scrollContent(scrollView(), 27);
    app.scrollContent(scrollView(), 28);
    app.scrollContent(scrollView(), 200);

    expect(told).toEqual([true]);

    app.scrollContent(scrollView(), 10);

    expect(told).toEqual([true, false]);
  });

  test("tells the app at 28 pt past titleArrivalOffset", async () => {
    const told: boolean[] = [];
    const app = await renderHeader({
      title: "About",
      titleArrivalOffset: 100,
      onTitleArrivedChange: (hasArrived) => {
        told.push(hasArrived);
      },
    });

    app.scrollContent(scrollView(), 127);

    expect(told).toEqual([]);

    app.scrollContent(scrollView(), 128);

    expect(told).toEqual([true]);
  });

  test("tells the app when a new titleArrivalOffset moves the threshold across the scroll", async () => {
    const told: boolean[] = [];
    const tell = (hasArrived: boolean) => {
      told.push(hasArrived);
    };
    const app = await renderHeader({ title: "About", onTitleArrivedChange: tell });

    app.scrollContent(scrollView(), 60);

    expect(told).toEqual([true]);

    app.setHeader({ title: "About", titleArrivalOffset: 100, onTitleArrivedChange: tell });

    expect(told).toEqual([true, false]);

    app.setHeader({ title: "About", titleArrivalOffset: 20, onTitleArrivedChange: tell });

    expect(told).toEqual([true, false, true]);
  });

  test("tells the app false as the title is removed, and true as it returns past the threshold", async () => {
    const told: boolean[] = [];
    const tell = (hasArrived: boolean) => {
      told.push(hasArrived);
    };
    const app = await renderHeader({ title: "Places", onTitleArrivedChange: tell });

    app.scrollContent(scrollView(), 60);
    app.setHeader({});

    expect(told).toEqual([true, false]);

    app.setHeader({ title: "Places", onTitleArrivedChange: tell });

    expect(told).toEqual([true, false, true]);
  });

  test("tells the app nothing as the title is removed and returns below the threshold", async () => {
    const told: boolean[] = [];
    const tell = (hasArrived: boolean) => {
      told.push(hasArrived);
    };
    const app = await renderHeader({ title: "Places", onTitleArrivedChange: tell });

    app.scrollContent(scrollView(), 10);
    app.setHeader({});
    app.setHeader({ title: "Places", onTitleArrivedChange: tell });

    expect(told).toEqual([]);

    app.scrollContent(scrollView(), 28);

    expect(told).toEqual([true]);
  });

  test("tells nothing more to a callback the screen takes away while the title stays", async () => {
    const told: boolean[] = [];
    const app = await renderHeader({
      title: "Places",
      onTitleArrivedChange: (hasArrived) => {
        told.push(hasArrived);
      },
    });

    app.setHeader({ title: "Places" });
    app.scrollContent(scrollView(), 60);

    expect(told).toEqual([]);
  });

  test("reports a throw from onTitleArrivedChange to onError, and the title still arrives", async () => {
    const failure = new Error("the app's callback failed");
    const app = await renderHeader(throwingArrival(failure));
    vi.useFakeTimers({ toFake: ["setTimeout"] });

    try {
      app.scrollContent(scrollView(), 28);

      expect(app.errors.reported).toEqual([
        { cause: failure, operation: "ui.scrollHeader.onTitleArrivedChange" },
      ]);
      expect(title().getAttribute("data-pointer-events")).toBe("box-none");
      expect(() => vi.runOnlyPendingTimers()).not.toThrow();
    } finally {
      vi.useRealTimers();
    }
  });

  test("rethrows a throw from onTitleArrivedChange on a later task without onError", async () => {
    const failure = new Error("the app's callback failed");
    const app = await renderHeader(throwingArrival(failure), { onError: "none" });
    vi.useFakeTimers({ toFake: ["setTimeout"] });

    try {
      expect(() => {
        app.scrollContent(scrollView(), 28);
      }).not.toThrow();
      expect(title().getAttribute("data-pointer-events")).toBe("box-none");
      expect(() => vi.runOnlyPendingTimers()).toThrow(failure);
    } finally {
      vi.useRealTimers();
    }
  });

  test("rethrows a throw from onError itself on a later task", async () => {
    const handlerFailure = new Error("onError failed");
    const app = await renderHeader(
      { ...throwingArrival(new Error("the app's callback failed")) },
      {
        onError: () => {
          throw handlerFailure;
        },
      },
    );
    vi.useFakeTimers({ toFake: ["setTimeout"] });

    try {
      app.scrollContent(scrollView(), 28);

      expect(() => vi.runOnlyPendingTimers()).toThrow(handlerFailure);
    } finally {
      vi.useRealTimers();
    }
  });

  test("as a button presses at the app's pressFeedback", async () => {
    const app = await renderHeader(
      { title: "Warsaw", onTitlePress: () => {} },
      { pressFeedback: { scale: 0.97, duration: 160 } },
    );

    expect(app.renderedPressableFeedbacks.at(-1)?.animation).toEqual({
      scale: { value: 0.97, timingConfig: { duration: 160 }, ignoreScaleCoefficient: true },
    });
  });

  test("as a button presses as HeroUI does without the app's pressFeedback", async () => {
    const app = await renderHeader({ title: "Warsaw", onTitlePress: () => {} });

    expect(app.renderedPressableFeedbacks.at(-1)).toEqual({});
  });
});

describe("ScrollHeader's setup errors", () => {
  test("throws outside a floating ScreenLayout header", async () => {
    const app = await launchApp();

    await expect(
      app.renderInApp(
        <app.ui.ScreenLayout padding="standalone" header={<app.ui.ScrollHeader title="Kraków" />}>
          <span />
        </app.ui.ScreenLayout>,
      ),
    ).rejects.toThrow(/ScrollHeader is used outside a floating ScreenLayout header/);
  });

  test("throws when UiProvider has no blur", async () => {
    const app = await launchApp({ hasBlur: false });

    await expect(
      app.renderInApp(
        <app.ui.ScreenLayout
          padding="standalone"
          headerMode="floating"
          header={<app.ui.ScrollHeader title="Kraków" />}>
          <span />
        </app.ui.ScreenLayout>,
      ),
    ).rejects.toThrow(/ScrollHeader needs the app's expo-blur/);
  });
});
