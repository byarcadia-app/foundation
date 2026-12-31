import { act, cleanup, screen } from "@testing-library/react";
import { useState } from "react";
import type { ReactNode } from "react";
import { describe, expect, expectTypeOf, test, vi } from "vite-plus/test";

import type { ScreenPadding, ScrollHeaderProps } from "#src/index.ts";
import { launchApp } from "#test/session.tsx";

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
        { cause: failure, operation: "ui.scrollHeader.titleArrivedChange" },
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

/** A view of the row: its `testID`, and the text or the views it holds. */
type RowView = { id: string; holds?: RowView[]; text?: string };

/** Where each view of the row lies, in the 393 pt the row takes. */
type Frames = Record<string, { x: number; width: number }>;

/** A `plain` `BackHeader`'s 44 pt button, 8 pt from the edge. */
const BACK = { x: 8, width: 44 };

/** A group of two 44 pt buttons, 8 pt apart, ending 16 pt from the trailing edge. */
const ACTIONS: RowView = { id: "actions", holds: [{ id: "share" }, { id: "more" }] };
const TWO_TRAILING = {
  actions: { x: 281, width: 96 },
  share: { x: 281, width: 44 },
  more: { x: 333, width: 44 },
};

const rowViews = (views: RowView[], View: App["View"]): ReactNode =>
  views.map(({ id, holds = [], text }) => (
    <View key={id} testID={id}>
      {text ?? rowViews(holds, View)}
    </View>
  ));

/**
 * A header whose row is `views`, laid out as `frames` says before iOS answers `onLayout`. `setRow`
 * replaces the row, as a screen's render would.
 */
async function renderRow(views: RowView[], frames: Frames, { hasDomReads = true } = {}) {
  const app = await launchApp();
  if (!hasDomReads) {
    app.dropDomReads();
  }
  let replaceViews: ((next: RowView[]) => void) | undefined;
  let laidOut = frames;

  function Screen(): ReactNode {
    const [row, setRow] = useState(views);
    replaceViews = setRow;
    return (
      <app.ui.ScreenLayout
        padding="standalone"
        headerMode="floating"
        header={
          <app.ui.ScrollHeader title="A long title a person typed">
            {rowViews(row, app.View)}
          </app.ui.ScrollHeader>
        }>
        <span />
      </app.ui.ScreenLayout>
    );
  }

  const layOut = () => {
    const rowElement = screen.getByTestId("scroll-header-row");
    app.placeInWindow(rowElement, { x: 0, width: 393 });
    for (const [id, frame] of Object.entries(laidOut)) {
      const view = screen.queryByTestId(id);
      if (view !== null) {
        app.placeInWindow(view, frame);
      }
    }
    app.fireLayout(rowElement, { height: 52 });
  };

  await app.renderInApp(<Screen />);
  layOut();

  return Object.assign(app, {
    setRow: (next: RowView[], nextFrames: Frames) => {
      laidOut = nextFrames;
      act(() => {
        replaceViews?.(next);
      });
      layOut();
    },
    /** The title's own distance from each edge: `undefined` where its class's 60 pt holds. */
    titleSides: () => {
      const { left, right } = app.styleOf(title());
      return { left, right };
    },
  });
}

/** A `BackHeader`'s row: the back button and, opposite it, what the screen adds. */
const backRow = (trailing: RowView[]): RowView[] => [
  { id: "bar", holds: [{ id: "back" }, ...trailing] },
];

/** The title keeps the 60 pt of its class. */
const CLASS_SIDES = { left: undefined, right: undefined };

describe("ScrollHeader's title beside the row's buttons", () => {
  const BAR = { x: 0, width: 393 };

  test("keeps 8 pt clear of two trailing buttons, by the same on both sides", async () => {
    const app = await renderRow(backRow([ACTIONS]), {
      bar: BAR,
      back: BACK,
      ...TWO_TRAILING,
    });

    expect(app.titleSides()).toEqual({ left: 120, right: 120 });
  });

  test("stays at its class's 60 pt with a back button alone", async () => {
    const app = await renderRow(backRow([]), { bar: BAR, back: BACK });

    expect(app.titleSides()).toEqual(CLASS_SIDES);
  });

  test("stays at its class's 60 pt with one trailing button", async () => {
    const app = await renderRow(backRow([{ id: "action" }]), {
      bar: BAR,
      back: BACK,
      action: { x: 337, width: 44 },
    });

    expect(app.titleSides()).toEqual(CLASS_SIDES);
  });

  test("keeps clear of a wide leading button", async () => {
    const app = await renderRow(
      [{ id: "bar", holds: [{ id: "edit", text: "Edit" }, { id: "close" }] }],
      {
        bar: BAR,
        edit: { x: 14, width: 80 },
        close: { x: 335, width: 44 },
      },
    );

    expect(app.titleSides()).toEqual({ left: 102, right: 102 });
  });

  test("measures the buttons inside a view that spans the middle, not the view", async () => {
    const app = await renderRow(
      backRow([{ id: "stretched", holds: [{ id: "first" }, { id: "second" }] }]),
      {
        bar: BAR,
        back: BACK,
        stretched: { x: 60, width: 317 },
        first: { x: 281, width: 44 },
        second: { x: 333, width: 44 },
      },
    );

    expect(app.titleSides()).toEqual({ left: 120, right: 120 });
  });

  test("measures the buttons inside two halves of the row that meet in the middle", async () => {
    const app = await renderRow(
      [
        {
          id: "bar",
          holds: [
            { id: "start-half", holds: [{ id: "back" }] },
            { id: "end-half", holds: [ACTIONS] },
          ],
        },
      ],
      {
        bar: BAR,
        "start-half": { x: 0, width: 196.5 },
        back: BACK,
        "end-half": { x: 196.5, width: 196.5 },
        ...TWO_TRAILING,
      },
    );

    expect(app.titleSides()).toEqual({ left: 120, right: 120 });
  });

  test("stays at its 60 pt beside halves of the row that a gap parts", async () => {
    const app = await renderRow(
      [
        {
          id: "bar",
          holds: [{ id: "start-half", holds: [{ id: "back" }] }, { id: "end-half" }],
        },
      ],
      {
        bar: BAR,
        "start-half": { x: 0, width: 188.5 },
        back: BACK,
        "end-half": { x: 204.5, width: 188.5 },
      },
    );

    expect(app.titleSides()).toEqual(CLASS_SIDES);
  });

  test("takes a wide empty view for a spacer, wherever it ends", async () => {
    const app = await renderRow(
      backRow([{ id: "spacer" }, { id: "grabber" }, { id: "other-spacer" }]),
      {
        bar: BAR,
        back: BACK,
        spacer: { x: 52, width: 126 },
        grabber: { x: 178, width: 36 },
        "other-spacer": { x: 214, width: 179 },
      },
    );

    expect(app.titleSides()).toEqual(CLASS_SIDES);
  });

  test("counts a button's own box, not the label inside its padding", async () => {
    const app = await renderRow(backRow([{ id: "save", holds: [{ id: "label", text: "Save" }] }]), {
      bar: BAR,
      back: BACK,
      save: { x: 261, width: 116 },
      label: { x: 277, width: 84 },
    });

    expect(app.titleSides()).toEqual({ left: 140, right: 140 });
  });

  test("leaves the title no room beside a label that reaches the row's middle", async () => {
    const app = await renderRow(
      backRow([{ id: "capsule", holds: [{ id: "label", text: "Save the changes" }] }]),
      {
        bar: BAR,
        back: BACK,
        capsule: { x: 177, width: 200 },
        label: { x: 193, width: 168 },
      },
    );

    // Twice 208 is wider than the row, so the title has no width to draw in.
    expect(app.titleSides()).toEqual({ left: 208, right: 208 });
  });

  test("keeps its 60 pt where a ref answers no DOM reads, as under the Jest preset", async () => {
    const frames = { bar: BAR, back: BACK, ...TWO_TRAILING };

    const app = await renderRow(backRow([ACTIONS]), frames, { hasDomReads: false });

    expect(app.titleSides()).toEqual(CLASS_SIDES);
  });

  test("takes no notice of a view that stands outside the row", async () => {
    const app = await renderRow(backRow([{ id: "off-screen" }]), {
      bar: BAR,
      back: BACK,
      "off-screen": { x: -500, width: 100 },
    });

    expect(app.titleSides()).toEqual(CLASS_SIDES);
  });

  test("reads the row on a render that no layout of the row follows, such as the arrival", async () => {
    const app = await renderRow(backRow([ACTIONS]), { bar: BAR, back: BACK });

    for (const [id, frame] of Object.entries(TWO_TRAILING)) {
      app.placeInWindow(screen.getByTestId(id), frame);
    }
    app.scrollContent(scrollView(), 28);

    expect(app.titleSides()).toEqual({ left: 120, right: 120 });
  });

  test("reads the row as the title starts to arrive, with no render to read it on", async () => {
    const app = await renderRow(backRow([ACTIONS]), { bar: BAR, back: BACK });

    app.stopFrameRenders();
    for (const [id, frame] of Object.entries(TWO_TRAILING)) {
      app.placeInWindow(screen.getByTestId(id), frame);
    }
    app.scrollContent(scrollView(), 1);

    expect(app.titleSides()).toEqual({ left: 120, right: 120 });
  });

  test("counts a control as wide as iOS 26's switch", async () => {
    const app = await renderRow(backRow([{ id: "switch" }]), {
      bar: BAR,
      back: BACK,
      switch: { x: 320, width: 65 },
    });

    expect(app.titleSides()).toEqual({ left: 81, right: 81 });
  });

  test("follows the buttons as a render adds and removes them", async () => {
    const app = await renderRow(backRow([]), { bar: BAR, back: BACK });

    app.setRow(backRow([ACTIONS]), { bar: BAR, back: BACK, ...TWO_TRAILING });

    expect(app.titleSides()).toEqual({ left: 120, right: 120 });

    app.setRow(backRow([]), { bar: BAR, back: BACK });

    expect(app.titleSides()).toEqual(CLASS_SIDES);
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
