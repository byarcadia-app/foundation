import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import type { ViewInstance, ViewStyle } from "react-native";
import type { SharedValue } from "react-native-reanimated";
import { describe, expect, expectTypeOf, test } from "vite-plus/test";

import { launchApp } from "#test/session.tsx";

import type { ScreenLayoutProps } from "./index.ts";

/** The padding classes on the node that holds the element with `testID`, in order. */
const paddingAround = (testID: string): string[] =>
  paddingOf(screen.getByTestId(testID).parentElement?.className ?? "");

const paddingOf = (classes: string): string[] =>
  classes.split(" ").filter((name) => /^p[xytb]?-/.test(name));

const classesAround = (testID: string): string[] =>
  (screen.getByTestId(testID).parentElement?.className ?? "").split(" ");

const SHAPES = [
  {
    padding: "tabbed",
    content: ["px-4", "pt-safe-offset-4", "pb-safe-offset-24"],
    footed: ["px-4", "pt-safe-offset-4", "pb-4"],
    headed: ["px-4", "pb-safe-offset-24"],
    headedFooted: ["px-4", "pb-4"],
    footer: ["px-4", "pt-4", "pb-safe-offset-24"],
    fab: "bottom-safe-offset-24",
  },
  {
    padding: "standalone",
    content: ["px-4", "pt-safe-offset-4", "pb-safe-offset-8"],
    footed: ["px-4", "pt-safe-offset-4", "pb-4"],
    headed: ["px-4", "pb-safe-offset-8"],
    headedFooted: ["px-4", "pb-4"],
    footer: ["px-4", "pt-4", "pb-safe-or-4"],
    fab: "bottom-safe-offset-8",
  },
  {
    padding: "pager",
    content: ["pt-safe-offset-4"],
    footed: ["pt-safe-offset-4"],
    headed: [],
    headedFooted: [],
    footer: ["px-6", "pt-4", "pb-safe-or-6"],
    fab: "bottom-safe-offset-8",
  },
  {
    padding: "step",
    content: ["px-6", "pb-safe-offset-8"],
    footed: ["px-6", "pb-4"],
    headed: ["px-6", "pb-safe-offset-8"],
    headedFooted: ["px-6", "pb-4"],
    footer: ["px-6", "pt-4", "pb-safe-or-6"],
    fab: "bottom-safe-offset-8",
  },
] as const;

describe("ScreenLayout", () => {
  test.each(SHAPES)(
    "$padding puts its insets on the content and lifts the FAB by its own",
    async ({ padding, content, fab }) => {
      const { ui } = await launchApp();

      render(
        <ui.ScreenLayout padding={padding} fab={<span data-testid="fab" />}>
          <span data-testid="content" />
        </ui.ScreenLayout>,
      );

      expect(paddingAround("content")).toEqual(content);
      expect(classesAround("fab")).toContain(fab);
    },
  );

  test.each(SHAPES)(
    "$padding hands the bottom inset to the footer and keeps a gap above it",
    async ({ padding, footed, footer }) => {
      const { ui } = await launchApp();

      render(
        <ui.ScreenLayout padding={padding} footer={<span data-testid="footer" />}>
          <span data-testid="content" />
        </ui.ScreenLayout>,
      );

      expect(paddingAround("content")).toEqual(footed);
      expect(paddingAround("footer")).toEqual(footer);
    },
  );

  test("the footer rides the keyboard and drops the home indicator's inset as it lifts", async () => {
    const app = await launchApp({ insets: { top: 59, bottom: 34 } });

    render(
      <app.ui.ScreenLayout padding="standalone" footer={<span data-testid="footer" />}>
        <span />
      </app.ui.ScreenLayout>,
    );

    expect(app.renderedStickyViews.at(-1)?.offset).toEqual({ opened: 34 });
  });

  test("footerClassName joins the footer's classes and leaves its inset in place", async () => {
    const { ui } = await launchApp();

    render(
      <ui.ScreenLayout
        padding="standalone"
        footer={<span data-testid="footer" />}
        footerClassName="px-6">
        <span />
      </ui.ScreenLayout>,
    );

    expect(paddingAround("footer")).toEqual(expect.arrayContaining(["pb-safe-or-4", "px-6"]));
  });

  test("a footer passed as false renders no footer and keeps the content's bottom inset", async () => {
    const app = await launchApp();

    render(
      <app.ui.ScreenLayout padding="standalone" footer={false}>
        <span data-testid="content" />
      </app.ui.ScreenLayout>,
    );

    expect(paddingAround("content")).toEqual(["px-4", "pt-safe-offset-4", "pb-safe-offset-8"]);
    expect(app.renderedStickyViews).toEqual([]);
  });

  test("a flow header takes the bare inset above the content, which drops its top inset", async () => {
    const { ui } = await launchApp();

    render(
      <ui.ScreenLayout padding="standalone" header={<span data-testid="header" />}>
        <span data-testid="content" />
      </ui.ScreenLayout>,
    );

    expect(paddingAround("header")).toEqual(["pt-safe"]);
    expect(paddingAround("content")).toEqual(["px-4", "pb-safe-offset-8"]);
    const header = screen.getByTestId("header");
    const content = screen.getByTestId("content");
    expect(header.compareDocumentPosition(content) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  test("a floating header lies over the content, which keeps its top inset", async () => {
    const { ui } = await launchApp();

    render(
      <ui.ScreenLayout
        padding="standalone"
        headerMode="floating"
        header={<span data-testid="header" />}>
        <span data-testid="content" />
      </ui.ScreenLayout>,
    );

    expect(classesAround("header")).toEqual(
      expect.arrayContaining(["absolute", "top-0", "pt-safe"]),
    );
    expect(paddingAround("content")).toContain("pt-safe-offset-4");
    const header = screen.getByTestId("header");
    const content = screen.getByTestId("content");
    expect(content.compareDocumentPosition(header) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  test("a floating header passed as false renders no header layer and keeps the top inset", async () => {
    const { ui } = await launchApp();

    render(
      <ui.ScreenLayout padding="standalone" headerMode="floating" header={false} testID="screen">
        <span data-testid="content" />
      </ui.ScreenLayout>,
    );

    expect(screen.getByTestId("screen").querySelector(".pt-safe")).toBeNull();
    expect(paddingAround("content")).toEqual(["px-4", "pt-safe-offset-4", "pb-safe-offset-8"]);
  });

  test("the content scrolls in a keyboard-aware scroll view by default", async () => {
    const app = await launchApp();

    render(
      <app.ui.ScreenLayout padding="standalone">
        <span data-testid="content" />
      </app.ui.ScreenLayout>,
    );

    expect(screen.getByTestId("scroll-view").contains(screen.getByTestId("content"))).toBe(true);
    expect(app.renderedScrollViews.at(-1)?.bottomOffset).toBe(8);
  });

  test("scrolls={false} renders no scroll view and puts the insets on the screen itself", async () => {
    const app = await launchApp();

    render(
      <app.ui.ScreenLayout padding="step" scrolls={false}>
        <span data-testid="content" />
      </app.ui.ScreenLayout>,
    );

    expect(screen.queryByTestId("scroll-view")).toBeNull();
    expect(app.renderedScrollViews).toEqual([]);
    expect(paddingAround("content")).toEqual(["px-6", "pb-safe-offset-8"]);
  });

  test('scrolls="child" renders no scroll view and leaves every inset to the child', async () => {
    const app = await launchApp();

    render(
      <app.ui.ScreenLayout padding="tabbed" scrolls="child" contentContainerClassName="bg-surface">
        <span data-testid="content" />
      </app.ui.ScreenLayout>,
    );

    expect(screen.queryByTestId("scroll-view")).toBeNull();
    expect(app.renderedScrollViews).toEqual([]);
    expect(classesAround("content")).toEqual(["flex-1", "bg-surface"]);
  });

  test.each(SHAPES)(
    "screenContentClasses($padding) returns the shape's literals, under a footer too",
    async ({ padding, content, footed }) => {
      const { ui } = await launchApp();

      expect(paddingOf(ui.screenContentClasses(padding))).toEqual(content);
      expect(paddingOf(ui.screenContentClasses(padding, { footer: true }))).toEqual(footed);
    },
  );

  test.each(SHAPES)(
    "screenContentClasses($padding) drops the top inset under a flow header, which takes it",
    async ({ padding, headed, headedFooted }) => {
      const { ui } = await launchApp();

      expect(paddingOf(ui.screenContentClasses(padding, { flowHeader: true }))).toEqual(headed);
      expect(
        paddingOf(ui.screenContentClasses(padding, { flowHeader: true, footer: true })),
      ).toEqual(headedFooted);
    },
  );

  test.each(
    SHAPES.flatMap(({ padding }) =>
      [false, true].flatMap((flowHeader) =>
        [false, true].map((footer) => ({ padding, flowHeader, footer })),
      ),
    ),
  )(
    "$padding with flowHeader=$flowHeader and footer=$footer: the scaffold's content and screenContentClasses agree",
    async ({ padding, flowHeader, footer }) => {
      const { ui } = await launchApp();

      render(
        <ui.ScreenLayout
          padding={padding}
          header={flowHeader ? <span /> : undefined}
          footer={footer ? <span /> : undefined}>
          <span data-testid="content" />
        </ui.ScreenLayout>,
      );

      expect(paddingAround("content")).toEqual(
        paddingOf(ui.screenContentClasses(padding, { flowHeader, footer })),
      );
    },
  );

  test('under scrolls="child" a flow header and the child clear the status bar once', async () => {
    const { ui } = await launchApp();

    render(
      <ui.ScreenLayout padding="tabbed" scrolls="child" header={<span data-testid="header" />}>
        <span
          data-testid="list"
          className={ui.screenContentClasses("tabbed", { flowHeader: true })}
        />
      </ui.ScreenLayout>,
    );

    expect(paddingAround("header")).toEqual(["pt-safe"]);
    expect(paddingOf(screen.getByTestId("list").className)).toEqual(["px-4", "pb-safe-offset-24"]);
  });

  test("the background renders behind the content and every other slot", async () => {
    const { ui } = await launchApp();

    render(
      <ui.ScreenLayout
        padding="standalone"
        testID="screen"
        header={<span data-testid="header" />}
        footer={<span data-testid="footer" />}
        fab={<span data-testid="fab" />}
        background={<span data-testid="background" />}>
        <span data-testid="content" />
      </ui.ScreenLayout>,
    );

    expect(screen.getByTestId("screen").firstElementChild).toBe(screen.getByTestId("background"));
  });

  test('refuses a floating header where scrolls is "child", and takes every other pair', async () => {
    const { ui } = await launchApp();
    type Base = Pick<ScreenLayoutProps, "children" | "padding">;

    // Built, never rendered: the type check is the proof, at the call site a screen writes.
    const refused = (
      // @ts-expect-error -- the child's scroll view has no room the scaffold can reserve.
      <ui.ScreenLayout padding="standalone" scrolls="child" headerMode="floating" header={<span />}>
        <span />
      </ui.ScreenLayout>
    );

    expect(refused).toBeTruthy();
    expectTypeOf<
      Base & { scrolls: "child"; headerMode: "floating" }
    >().not.toExtend<ScreenLayoutProps>();
    expectTypeOf<Base & { scrolls: "child"; headerMode: "flow" }>().toExtend<ScreenLayoutProps>();
    expectTypeOf<Base & { scrolls: "child" }>().toExtend<ScreenLayoutProps>();
    expectTypeOf<Base & { scrolls: true; headerMode: "floating" }>().toExtend<ScreenLayoutProps>();
    expectTypeOf<Base & { scrolls: true; headerMode: "flow" }>().toExtend<ScreenLayoutProps>();
    expectTypeOf<Base & { scrolls: false; headerMode: "floating" }>().toExtend<ScreenLayoutProps>();
    expectTypeOf<Base & { scrolls: false; headerMode: "flow" }>().toExtend<ScreenLayoutProps>();
    expectTypeOf<Base & { headerMode: "floating" }>().toExtend<ScreenLayoutProps>();
    expectTypeOf<Base & { headerMode: "flow" }>().toExtend<ScreenLayoutProps>();
  });

  test("no prop takes a glow or a design board", () => {
    expectTypeOf<ScreenLayoutProps>().not.toHaveProperty("glow");
    expectTypeOf<ScreenLayoutProps>().not.toHaveProperty("devBoard");
  });
});

describe("useKeyboardSqueeze", () => {
  test("outside a keyboard block a field gives up no points", async () => {
    const { ui } = await launchApp();
    let squeeze: number | undefined;
    const Field = () => {
      squeeze = ui.useKeyboardSqueeze().get();
      return null;
    };

    render(<Field />);

    expect(squeeze).toBe(0);
  });
});

/** The parent of the element with `testID`: the view the scaffold wraps that slot in. */
const viewAround = (testID: string): Element => {
  const parent = screen.getByTestId(testID).parentElement;
  if (parent === null) {
    throw new Error(`${testID} has no parent`);
  }
  return parent;
};

const scrollView = (): Element => screen.getByTestId("scroll-view");

/** The keyboard block a test renders inside the scaffold. */
const blockView = (): Element => screen.getByTestId("block");

const contentContainer = (): Element => {
  const container = scrollView().firstElementChild;
  if (container === null) {
    throw new Error("the scroll view has no content container");
  }
  return container;
};

describe("ScreenLayout's floating header", () => {
  test("reserves its measured height as the content's top padding, and nothing before", async () => {
    const app = await launchApp({ insets: { top: 59 } });

    render(
      <app.ui.ScreenLayout
        padding="standalone"
        headerMode="floating"
        header={<span data-testid="header" />}>
        <span data-testid="content" />
      </app.ui.ScreenLayout>,
    );

    expect(app.renderedScrollViews.at(-1)?.contentContainerStyle).toBeUndefined();
    expect(app.styleOf(contentContainer())).toEqual({});

    app.fireLayout(viewAround("header"), { height: 0 });

    expect(app.renderedScrollViews.at(-1)?.contentContainerStyle).toBeUndefined();

    app.fireLayout(viewAround("header"), { height: 103 });

    expect(app.renderedScrollViews.at(-1)?.contentContainerStyle).toEqual({ paddingTop: 103 });
    expect(app.styleOf(contentContainer())).toEqual({ paddingTop: 103 });
  });

  test("reserves its measured height over content that does not scroll", async () => {
    const app = await launchApp({ insets: { top: 59 } });

    render(
      <app.ui.ScreenLayout
        padding="standalone"
        scrolls={false}
        headerMode="floating"
        header={<span data-testid="header" />}>
        <span data-testid="content" />
      </app.ui.ScreenLayout>,
    );

    expect(app.styleOf(viewAround("content"))).toEqual({});

    app.fireLayout(viewAround("header"), { height: 103 });

    expect(app.styleOf(viewAround("content"))).toEqual({ paddingTop: 103 });
  });
});

describe("ScreenLayout's scrollOffset", () => {
  test("takes the content's vertical offset on each scroll", async () => {
    const app = await launchApp();
    const scrollOffset = app.makeMutable(0);

    render(
      <app.ui.ScreenLayout padding="standalone" scrollOffset={scrollOffset}>
        <span />
      </app.ui.ScreenLayout>,
    );

    app.scrollContent(scrollView(), 120);

    expect(scrollOffset.get()).toBe(120);

    app.scrollContent(scrollView(), 0);

    expect(scrollOffset.get()).toBe(0);
  });
});

type App = Awaited<ReturnType<typeof launchApp>>;

/** The layer over the footer's top edge the content fades into; FooterLayer is the other one. */
const scrollFade = (): Element | undefined =>
  [...viewAround("footer").children].find((layer) => layer.className === "absolute inset-x-0");

const opacityOfFade = (app: App): ViewStyle["opacity"] => {
  const fade = scrollFade();
  if (fade === undefined) {
    throw new Error("no scroll fade");
  }
  return app.styleOf(fade).opacity;
};

/** A footed screen whose viewport is 700 pt tall over content `contentHeight` tall. */
const renderFootedScreen = async (contentHeight: number): Promise<App> => {
  const app = await launchApp();
  render(
    <app.ui.ScreenLayout padding="standalone" footer={<span data-testid="footer" />}>
      <span />
    </app.ui.ScreenLayout>,
  );
  app.fireLayout(scrollView(), { height: 700 });
  app.resizeContent(scrollView(), contentHeight);
  return app;
};

describe("ScreenLayout's scroll fade", () => {
  test("shows while content remains below the footer and hides at the end", async () => {
    // 500 pt scroll below the viewport; the fade runs over the last 40.
    const app = await renderFootedScreen(1200);

    expect(opacityOfFade(app)).toBe(1);

    app.scrollContent(scrollView(), 480);

    expect(opacityOfFade(app)).toBe(0.5);

    app.scrollContent(scrollView(), 500);

    expect(opacityOfFade(app)).toBe(0);
  });

  test("stays hidden over content that fits the viewport", async () => {
    const app = await renderFootedScreen(600);

    expect(opacityOfFade(app)).toBe(0);
  });

  test("yields to the footer's layer while the keyboard is up", async () => {
    const app = await renderFootedScreen(1200);

    app.showKeyboard(336);

    expect(opacityOfFade(app)).toBe(0);

    app.hideKeyboard();

    expect(opacityOfFade(app)).toBe(1);
  });

  test("renders nowhere the scaffold does not scroll", async () => {
    const app = await launchApp();
    render(
      <app.ui.ScreenLayout
        padding="standalone"
        scrolls={false}
        footer={<span data-testid="footer" />}>
        <span />
      </app.ui.ScreenLayout>,
    );

    expect(scrollFade()).toBeUndefined();
  });
});

describe("ScreenLayout's keyboardBlock", () => {
  const KEYBOARD = 336;

  type KeyboardScenario = {
    /** The block's frame in the window as the keyboard rises. */
    blockFrame: { y: number; height: number };
    /** The focused field's top in the window. */
    inputTop: number;
    hasFooter?: boolean;
    floatingHeaderHeight?: number;
    /** Where the content has scrolled to before the field is focused. */
    scrolledBy?: number;
    /** False leaves the measures of the rising keyboard unanswered, as on a device that is slow. */
    awaitsMeasures?: boolean;
  };

  /**
   * A standalone screen on an iPhone with a home indicator, its scroll view at the window's top, and
   * a footer 104 pt tall, 34 of them its inset: lifted, it covers 70 pt and its 24 pt fade.
   */
  const raiseKeyboardOver = async ({
    blockFrame,
    inputTop,
    hasFooter = true,
    floatingHeaderHeight,
    scrolledBy,
    awaitsMeasures = true,
  }: KeyboardScenario) => {
    const app = await launchApp({ insets: { top: 59, bottom: 34 } });
    const block = createRef<ViewInstance>();
    let squeeze: SharedValue<number> | undefined;
    const Field = () => {
      squeeze = app.ui.useKeyboardSqueeze();
      return null;
    };

    render(
      <app.ui.ScreenLayout
        padding="standalone"
        keyboardBlock={block}
        headerMode="floating"
        header={floatingHeaderHeight === undefined ? undefined : <span data-testid="header" />}
        footer={hasFooter ? <span data-testid="footer" /> : undefined}>
        <app.View ref={block} testID="block">
          <Field />
        </app.View>
      </app.ui.ScreenLayout>,
    );

    app.placeInWindow(scrollView(), { y: 0, height: app.windowSize.height });
    if (hasFooter) {
      app.fireLayout(viewAround("footer"), { height: 104 });
    }
    if (floatingHeaderHeight !== undefined) {
      app.fireLayout(viewAround("header"), { height: floatingHeaderHeight });
    }
    if (scrolledBy !== undefined) {
      app.scrollContent(scrollView(), scrolledBy);
    }
    app.placeInWindow(blockView(), blockFrame);
    app.focusInput(inputTop);
    app.showKeyboard(KEYBOARD);
    if (awaitsMeasures) {
      await app.settleMeasures();
    }

    return { ...app, squeeze: () => squeeze?.get() };
  };

  test("scrolls a block below the lifted footer up by the overlap", async () => {
    // The band ends at 852 - 336 - 70 - 24 = 422; the block ends at 520.
    const app = await raiseKeyboardOver({ blockFrame: { y: 400, height: 120 }, inputTop: 420 });

    expect(app.scrolledTo).toEqual([{ y: 98, animated: true }]);
    expect(app.squeeze()).toBe(0);
  });

  test("adds the overlap to where the content has already scrolled", async () => {
    const app = await raiseKeyboardOver({
      blockFrame: { y: 400, height: 120 },
      inputTop: 420,
      scrolledBy: 50,
    });

    expect(app.scrolledTo).toEqual([{ y: 148, animated: true }]);
  });

  test("scrolls by nothing when the block is clear of the lifted footer", async () => {
    const app = await raiseKeyboardOver({ blockFrame: { y: 200, height: 120 }, inputTop: 220 });

    expect(app.scrolledTo).toEqual([]);
  });

  test("scrolls by nothing when the focused field lies outside the block", async () => {
    const app = await raiseKeyboardOver({ blockFrame: { y: 400, height: 120 }, inputTop: 300 });

    expect(app.scrolledTo).toEqual([]);
  });

  test("without a footer keeps the block a gap above the keyboard", async () => {
    // The band ends at 852 - 336 - 8 = 508; the block ends at 570.
    const app = await raiseKeyboardOver({
      blockFrame: { y: 450, height: 120 },
      inputTop: 470,
      hasFooter: false,
    });

    expect(app.scrolledTo).toEqual([{ y: 62, animated: true }]);
  });

  test("squeezes a block taller than the band and lifts its top to the band's", async () => {
    // The band runs 0 to 422: a block 500 tall gives up 78 and its top scrolls from 100 to 0.
    const app = await raiseKeyboardOver({ blockFrame: { y: 100, height: 500 }, inputTop: 150 });

    expect(app.squeeze()).toBe(78);
    expect(app.scrolledTo).toEqual([{ y: 100, animated: true }]);

    app.hideKeyboard();

    expect(app.squeeze()).toBe(0);
  });

  test("keeps no squeeze when the keyboard falls before the measure answers", async () => {
    const app = await raiseKeyboardOver({
      blockFrame: { y: 100, height: 500 },
      inputTop: 150,
      awaitsMeasures: false,
    });

    app.hideKeyboard();
    await app.settleMeasures();

    expect(app.squeeze()).toBe(0);
  });

  test("squeezes again when the keyboard rises after a fall", async () => {
    const app = await raiseKeyboardOver({ blockFrame: { y: 100, height: 500 }, inputTop: 150 });

    app.hideKeyboard();
    app.showKeyboard(KEYBOARD);
    await app.settleMeasures();

    expect(app.squeeze()).toBe(78);
  });

  test("scrolls no further once the keyboard is up and the block sits where the scroll took it", async () => {
    const app = await raiseKeyboardOver({ blockFrame: { y: 400, height: 120 }, inputTop: 420 });

    app.placeInWindow(blockView(), { y: 302, height: 120 });
    app.settleKeyboard(KEYBOARD);
    await app.settleMeasures();

    expect(app.scrolledTo).toEqual([{ y: 98, animated: true }]);
  });

  test("finishes a scroll that fell short once the keyboard is up", async () => {
    // The content stopped at 90, so the block sits at 310 and still overlaps the band by 8.
    const app = await raiseKeyboardOver({ blockFrame: { y: 400, height: 120 }, inputTop: 420 });

    app.scrollContent(scrollView(), 90);
    app.placeInWindow(blockView(), { y: 310, height: 120 });
    app.settleKeyboard(KEYBOARD);
    await app.settleMeasures();

    expect(app.scrolledTo).toEqual([
      { y: 98, animated: true },
      { y: 98, animated: true },
    ]);
  });

  test("keeps the squeeze once the keyboard is up and the squeezed block fills the band", async () => {
    // The block now runs 0 to 422, 78 short of its whole 500.
    const app = await raiseKeyboardOver({ blockFrame: { y: 100, height: 500 }, inputTop: 150 });

    app.placeInWindow(blockView(), { y: 0, height: 422 });
    app.settleKeyboard(KEYBOARD);
    await app.settleMeasures();

    expect(app.squeeze()).toBe(78);
    expect(app.scrolledTo).toEqual([{ y: 100, animated: true }]);
  });

  test("starts the band below a floating header's measured height", async () => {
    // The band runs 96 to 422: a block 500 tall gives up 174 and its top scrolls from 120 to 96.
    const app = await raiseKeyboardOver({
      blockFrame: { y: 120, height: 500 },
      inputTop: 150,
      floatingHeaderHeight: 96,
    });

    expect(app.squeeze()).toBe(174);
    expect(app.scrolledTo).toEqual([{ y: 24, animated: true }]);
  });
});
