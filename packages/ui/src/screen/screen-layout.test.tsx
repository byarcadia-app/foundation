import { act, render, screen } from "@testing-library/react";
import { cloneElement, createRef, useState } from "react";
import type { RefObject } from "react";
import type { ViewInstance, ViewStyle } from "react-native";
import type { SharedValue } from "react-native-reanimated";
import { describe, expect, expectTypeOf, test, vi } from "vite-plus/test";

import type { ScreenLayoutProps, ScreenScroll, ScreenScrollRef } from "#src/index.ts";
import { scrollEventAt } from "#test/scrollers.ts";
import { launchApp } from "#test/session.tsx";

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
  {
    padding: "sheet",
    content: ["px-4", "pb-safe-offset-8"],
    footed: ["px-4", "pb-4"],
    headed: ["px-4", "pb-safe-offset-8"],
    headedFooted: ["px-4", "pb-4"],
    footer: ["px-4", "pt-4", "pb-safe-or-4"],
    fab: "bottom-safe-offset-8",
  },
] as const;

describe("ScreenLayout", () => {
  test.each(SHAPES)(
    "$padding puts its insets on the content and lifts the FAB by its own",
    async ({ padding, content, fab }) => {
      const { ui, renderInApp } = await launchApp();

      await renderInApp(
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
      const { ui, renderInApp } = await launchApp();

      await renderInApp(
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

    await app.renderInApp(
      <app.ui.ScreenLayout padding="standalone" footer={<span data-testid="footer" />}>
        <span />
      </app.ui.ScreenLayout>,
    );
    expect(app.styleOf(viewAround("footer")).transform).toEqual([{ translateY: 0 }]);

    app.showKeyboard(336);
    expect(app.styleOf(viewAround("footer")).transform).toEqual([{ translateY: 34 - 336 }]);

    app.hideKeyboard();
    expect(app.styleOf(viewAround("footer")).transform).toEqual([{ translateY: 0 }]);
  });

  test("footerClassName joins the footer's classes and leaves its inset in place", async () => {
    const { ui, renderInApp } = await launchApp();

    await renderInApp(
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

    const { container } = await app.renderInApp(
      <app.ui.ScreenLayout padding="standalone" footer={false}>
        <span data-testid="content" />
      </app.ui.ScreenLayout>,
    );

    expect(paddingAround("content")).toEqual(["px-4", "pt-safe-offset-4", "pb-safe-offset-8"]);
    expect(container.querySelector(".bottom-0")).toBeNull();
  });

  test("a flow header takes the bare inset above the content, which drops its top inset", async () => {
    const { ui, renderInApp } = await launchApp();

    await renderInApp(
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
    const { ui, renderInApp } = await launchApp();

    await renderInApp(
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
    const { ui, renderInApp } = await launchApp();

    await renderInApp(
      <ui.ScreenLayout padding="standalone" headerMode="floating" header={false}>
        <span data-testid="content" />
      </ui.ScreenLayout>,
    );

    expect(document.querySelector(".pt-safe")).toBeNull();
    expect(paddingAround("content")).toEqual(["px-4", "pt-safe-offset-4", "pb-safe-offset-8"]);
  });

  test("the content scrolls in a keyboard-aware scroll view by default", async () => {
    const app = await launchApp();

    await app.renderInApp(
      <app.ui.ScreenLayout padding="standalone">
        <span data-testid="content" />
      </app.ui.ScreenLayout>,
    );

    expect(screen.getByTestId("scroll-view").contains(screen.getByTestId("content"))).toBe(true);
    expect(app.renderedScrollViews.at(-1)?.bottomOffset).toBe(8);
  });

  test("scrolls={false} renders no scroll view and puts the insets on the screen itself", async () => {
    const app = await launchApp();

    await app.renderInApp(
      <app.ui.ScreenLayout padding="step" scrolls={false}>
        <span data-testid="content" />
      </app.ui.ScreenLayout>,
    );

    expect(screen.queryByTestId("scroll-view")).toBeNull();
    expect(app.renderedScrollViews).toEqual([]);
    expect(paddingAround("content")).toEqual(["px-6", "pb-safe-offset-8"]);
  });

  test('scrolls="child" renders no scroll view and hands the child everything for its own', async () => {
    const app = await launchApp();
    const { List, read } = childReader(app);

    await app.renderInApp(
      <app.ui.ScreenLayout
        padding="tabbed"
        scrolls="child"
        className="bg-surface"
        contentContainerClassName="gap-2"
        testID="list">
        <List />
      </app.ui.ScreenLayout>,
    );

    expect(screen.queryByTestId("scroll-view")).toBeNull();
    expect(app.renderedScrollViews).toEqual([]);
    expect(read()).toMatchObject({ className: "bg-surface", testID: "list" });
    expect(paddingOf(read()?.contentContainerClassName ?? "")).toEqual([
      "px-4",
      "pt-safe-offset-4",
      "pb-safe-offset-24",
    ]);
    expect(read()?.contentContainerClassName.split(" ")).toContain("gap-2");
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
      const { ui, renderInApp } = await launchApp();

      await renderInApp(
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
    const { ui, renderInApp } = await launchApp();

    await renderInApp(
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
    const { ui, renderInApp } = await launchApp();

    const { container } = await renderInApp(
      <ui.ScreenLayout
        padding="standalone"
        header={<span data-testid="header" />}
        footer={<span data-testid="footer" />}
        fab={<span data-testid="fab" />}
        background={<span data-testid="background" />}>
        <span data-testid="content" />
      </ui.ScreenLayout>,
    );

    expect(container.firstElementChild).toBe(screen.getByTestId("background"));
  });

  test("takes every pair of scrolls and headerMode, and a scroll ref only where it scrolls itself", async () => {
    const { ui } = await launchApp();
    type Base = Pick<ScreenLayoutProps, "children" | "padding">;
    type OwnScroll = {
      scrollRef: RefObject<ScreenScrollRef | null>;
      onContentSizeChange: (width: number, height: number) => void;
    };

    // Built, never rendered: the type check is the proof, at the call site a screen writes.
    const childRef = (
      // @ts-expect-error -- a child that is the scroll view owns its own ref.
      <ui.ScreenLayout padding="sheet" scrolls="child" scrollRef={createRef<ScreenScrollRef>()}>
        <span />
      </ui.ScreenLayout>
    );
    const stillSize = (
      // @ts-expect-error -- a screen that does not scroll has no scroll view to hand over.
      <ui.ScreenLayout padding="sheet" scrolls={false} onContentSizeChange={() => {}}>
        <span />
      </ui.ScreenLayout>
    );

    expect(childRef).toBeTruthy();
    expect(stillSize).toBeTruthy();
    expectTypeOf<Base & OwnScroll>().toExtend<ScreenLayoutProps>();
    expectTypeOf<Base & OwnScroll & { scrolls: true }>().toExtend<ScreenLayoutProps>();
    expectTypeOf<Base & { scrolls: boolean }>().toExtend<ScreenLayoutProps>();
    expectTypeOf<
      Base & { scrolls: "child"; headerMode: "floating" }
    >().toExtend<ScreenLayoutProps>();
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

/** A child scroll view that keeps what `useScreenScroll` last handed it. */
const childReader = (app: Awaited<ReturnType<typeof launchApp>>) => {
  const reads = vi.fn<(scroll: ScreenScroll) => void>();
  const List = () => {
    reads(app.ui.useScreenScroll());
    return <span data-testid="list" />;
  };
  return { List, read: (): ScreenScroll | undefined => reads.mock.lastCall?.[0] };
};

/** A screen's content, which a `scrolls="child"` layout takes for its scroll view. */
const Content = () => <span data-testid="content" />;

describe("ScreenLayout under the screen", () => {
  const Slots = { footer: <span />, fab: <span /> };

  test.each([true, false, "child"] as const)(
    "with scrolls=%s draws no View between the screen and the scroll view or content",
    async (scrolls) => {
      const app = await launchApp();

      const { container } = await app.renderInApp(
        <app.ui.ScreenLayout
          padding="standalone"
          scrolls={scrolls}
          footer={Slots.footer}
          fab={Slots.fab}>
          <Content />
        </app.ui.ScreenLayout>,
      );

      const content = screen.getByTestId("content");
      const first =
        scrolls === true
          ? scrollView()
          : scrolls === false
            ? (content.parentElement ?? content)
            : content;
      expect(container.firstElementChild).toBe(first);
    },
  );

  test("under a native header the scroll view takes iOS's insets and no top inset", async () => {
    const app = await launchApp({ insets: { top: 59 } });

    await app.renderInApp(
      <app.headerShownContext value>
        <app.ui.ScreenLayout padding="standalone">
          <span data-testid="content" />
        </app.ui.ScreenLayout>
      </app.headerShownContext>,
    );

    expect(scrollView().getAttribute("data-content-inset-adjustment")).toBe("automatic");
    expect(paddingAround("content")).toEqual(["px-4", "pb-8"]);
  });

  test("under a native header a screen that stays still takes no top inset and keeps its bottom one", async () => {
    const app = await launchApp({ insets: { top: 59 } });

    await app.renderInApp(
      <app.headerShownContext value>
        <app.ui.ScreenLayout padding="standalone" scrolls={false}>
          <span data-testid="content" />
        </app.ui.ScreenLayout>
      </app.headerShownContext>,
    );

    // An opaque bar puts the screen below itself, so the status bar's inset would pad it twice.
    expect(paddingAround("content")).toEqual(["px-4", "pb-safe-offset-8"]);
  });

  test("under a native header the content keeps its own height, which iOS's insets add to", async () => {
    const app = await launchApp();

    await app.renderInApp(
      <app.headerShownContext value>
        <app.ui.ScreenLayout padding="sheet">
          <span data-testid="content" />
        </app.ui.ScreenLayout>
      </app.headerShownContext>,
    );

    expect(classesAround("content")).not.toContain("grow");
  });

  test("under a native header a screen grows its content by its own class", async () => {
    const app = await launchApp();

    await app.renderInApp(
      <app.headerShownContext value>
        <app.ui.ScreenLayout padding="sheet" contentContainerClassName="grow">
          <span data-testid="content" />
        </app.ui.ScreenLayout>
      </app.headerShownContext>,
    );

    expect(classesAround("content")).toContain("grow");
  });

  test("without a native header the content fills the scroll view", async () => {
    const app = await launchApp();

    await app.renderInApp(
      <app.ui.ScreenLayout padding="sheet">
        <span data-testid="content" />
      </app.ui.ScreenLayout>,
    );

    expect(classesAround("content")).toContain("grow");
  });

  test("without a native header iOS adjusts no inset", async () => {
    const app = await launchApp();

    await app.renderInApp(
      <app.ui.ScreenLayout padding="standalone">
        <span />
      </app.ui.ScreenLayout>,
    );

    expect(scrollView().getAttribute("data-content-inset-adjustment")).toBe("never");
  });

  test("hands a child scroll view iOS's insets under a native header", async () => {
    const app = await launchApp();
    const { List, read } = childReader(app);

    await app.renderInApp(
      <app.headerShownContext value>
        <app.ui.ScreenLayout padding="tabbed" scrolls="child">
          <List />
        </app.ui.ScreenLayout>
      </app.headerShownContext>,
    );

    expect(read()?.contentInsetAdjustmentBehavior).toBe("automatic");
    expect(paddingOf(read()?.contentContainerClassName ?? "")).toEqual(["px-4", "pb-24"]);
  });

  test("ends the scroll view at the footer's top edge", async () => {
    const app = await launchApp();

    await app.renderInApp(
      <app.ui.ScreenLayout padding="standalone" footer={<span data-testid="footer" />}>
        <span />
      </app.ui.ScreenLayout>,
    );

    expect(classesAround("footer")).toEqual(expect.arrayContaining(["absolute", "bottom-0"]));
    app.fireLayout(viewAround("footer"), { height: 104 });

    expect(app.styleOf(scrollView())).toMatchObject({ marginBottom: 104 });
  });

  test("puts className and testID on the scroll view, or on the content that does not scroll", async () => {
    const app = await launchApp();

    await app.renderInApp(
      <app.ui.ScreenLayout padding="standalone" className="bg-overlay" testID="scrolling">
        <span />
      </app.ui.ScreenLayout>,
    );
    await app.renderInApp(
      <app.ui.ScreenLayout
        padding="standalone"
        scrolls={false}
        className="bg-overlay"
        testID="still">
        <span />
      </app.ui.ScreenLayout>,
    );

    expect(screen.getByTestId("scrolling").className.split(" ")).toContain("bg-overlay");
    expect(screen.getByTestId("still").className.split(" ")).toContain("bg-overlay");
  });
});

describe("useScreenOptions", () => {
  test("draws each screen of the Stack on the theme's background", async () => {
    const app = await launchApp();
    app.setCSSVariables({ light: { "--color-background": "the-app-background" }, dark: {} });
    let options: unknown;
    const Layout = () => {
      options = app.ui.useScreenOptions();
      return null;
    };

    render(<Layout />);

    expect(options).toEqual({ contentStyle: { backgroundColor: "the-app-background" } });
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

    await app.renderInApp(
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

    await app.renderInApp(
      <app.ui.ScreenLayout
        padding="standalone"
        scrolls={false}
        headerMode="floating"
        header={<span data-testid="header" />}>
        <span data-testid="content" />
      </app.ui.ScreenLayout>,
    );

    expect(app.styleOf(viewAround("content")).paddingTop).toBeUndefined();

    app.fireLayout(viewAround("header"), { height: 103 });

    expect(app.styleOf(viewAround("content")).paddingTop).toBe(103);
  });
});

describe("ScreenLayout's scrollOffset", () => {
  test("takes the content's vertical offset on each scroll", async () => {
    const app = await launchApp();
    const scrollOffset = app.makeMutable(0);

    await app.renderInApp(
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

/** The ground a lifted footer stands on. */
const footerLayer = (): Element => {
  const layer = [...viewAround("footer").children].find(
    (child) => child.className === "absolute inset-x-0 bottom-0",
  );
  if (layer === undefined) {
    throw new Error("no footer layer");
  }
  return layer;
};

const opacityOfFade = (app: App): ViewStyle["opacity"] => {
  const fade = scrollFade();
  if (fade === undefined) {
    throw new Error("no scroll fade");
  }
  return app.styleOf(fade).opacity;
};

/** A footed screen whose viewport is 700 pt tall over content `contentHeight` tall. */
const renderFootedScreen = async (
  contentHeight: number,
  launch?: Parameters<typeof launchApp>[0],
): Promise<App> => {
  const app = await launchApp(launch);
  await app.renderInApp(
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

  test("stays, and the footer stays down, when iOS announces a keyboard of no height", async () => {
    const app = await renderFootedScreen(1200, { insets: { bottom: 34 } });

    // iPhone Duo folding: a `keyboardWillShow` of height 0, and no `keyboardWillHide` after it.
    app.showKeyboard(0);

    expect(app.styleOf(viewAround("footer")).transform).toEqual([{ translateY: 0 }]);
    expect(app.styleOf(footerLayer()).opacity).toBe(0);
    expect(opacityOfFade(app)).toBe(1);

    app.showKeyboard(336);

    expect(app.styleOf(viewAround("footer")).transform).toEqual([{ translateY: 34 - 336 }]);
    expect(app.styleOf(footerLayer()).opacity).toBe(1);
    expect(opacityOfFade(app)).toBe(0);
  });

  test("renders nowhere the scaffold does not scroll", async () => {
    const app = await launchApp();
    await app.renderInApp(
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

    await app.renderInApp(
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

describe("ScreenLayout in a sheet", () => {
  test.each(["flow", "floating"] as const)(
    "puts a %s header at the sheet's top edge, with no inset",
    async (headerMode) => {
      const { ui, renderInApp } = await launchApp({ insets: { top: 59 } });

      await renderInApp(
        <ui.ScreenLayout
          padding="sheet"
          headerMode={headerMode}
          header={<span data-testid="header" />}>
          <span data-testid="content" />
        </ui.ScreenLayout>,
      );

      expect(classesAround("header").filter((name) => name.includes("safe"))).toEqual([]);
      expect(paddingAround("content")).toEqual(["px-4", "pb-safe-offset-8"]);
    },
  );
});

/** iPhone Duo's insets: the status bar and the Dynamic Island run down the trailing edge. */
const DUO_INSETS = { top: 0, right: 84, bottom: 34, left: 0 };

/** The side margins the host view drawn as `element` received. */
const sideMarginsOf = (app: App, element: Element) => {
  const { marginLeft, marginRight } = app.styleOf(element);
  return { marginLeft, marginRight };
};

const DUO_MARGINS = { marginLeft: 0, marginRight: 84 };
const NO_MARGINS = { marginLeft: undefined, marginRight: undefined };

const FULL_SCREEN_SHAPES = ["tabbed", "standalone", "pager", "step"] as const;

/** The view that hands a sheet its laid-out size. */
const sheetRuler = (): Element => {
  const ruler = document.querySelector(".inset-0");
  if (ruler === null) {
    throw new Error("the sheet renders no view to measure");
  }
  return ruler;
};

/** The same side margins on each slot a sheet test renders. */
const onEachSlot = <Margins,>(margins: Margins) => ({
  header: margins,
  content: margins,
  footer: margins,
  fab: margins,
});

/** A sheet tall enough to start beside the status bar, in the window's 852 pt. */
const TALL = 800;

/**
 * A sheet in a window 393 by 852 pt, laid out `size` large when one is given: the side margins of
 * each of its slots. The device is iPhone Duo, whose status bar takes the trailing 84 pt, or the
 * one `insets` gives.
 */
const renderSheet = async (
  headerMode: "flow" | "floating",
  size?: { width: number; height: number },
  options: Parameters<typeof launchApp>[0] = { insets: DUO_INSETS },
) => {
  const app = await launchApp(options);
  await app.renderInApp(
    <app.ui.ScreenLayout
      padding="sheet"
      headerMode={headerMode}
      header={<span data-testid="header" />}
      footer={<span data-testid="footer" />}
      fab={<span data-testid="fab" />}>
      <span />
    </app.ui.ScreenLayout>,
  );
  if (size !== undefined) {
    app.fireLayout(sheetRuler(), size);
  }
  return {
    header: sideMarginsOf(app, viewAround("header")),
    content: sideMarginsOf(app, contentContainer()),
    footer: sideMarginsOf(app, viewAround("footer")),
    fab: sideMarginsOf(app, viewAround("fab")),
  };
};

describe("ScreenLayout's side insets", () => {
  test.each(FULL_SCREEN_SHAPES.filter((padding) => padding !== "pager"))(
    "%s keeps its content clear of the side insets, outside the gutter",
    async (padding) => {
      const app = await launchApp({ insets: DUO_INSETS });

      await app.renderInApp(
        <app.ui.ScreenLayout padding={padding}>
          <span data-testid="content" />
        </app.ui.ScreenLayout>,
      );

      expect(sideMarginsOf(app, contentContainer())).toEqual(DUO_MARGINS);
      expect(paddingAround("content")).toContain(padding === "step" ? "px-6" : "px-4");
    },
  );

  test.each(FULL_SCREEN_SHAPES)(
    "%s keeps its header, footer and FAB clear of the side insets",
    async (padding) => {
      const app = await launchApp({ insets: DUO_INSETS });

      await app.renderInApp(
        <app.ui.ScreenLayout
          padding={padding}
          header={<span data-testid="header" />}
          footer={<span data-testid="footer" />}
          fab={<span data-testid="fab" />}>
          <span />
        </app.ui.ScreenLayout>,
      );

      expect(sideMarginsOf(app, viewAround("header"))).toEqual(DUO_MARGINS);
      expect(sideMarginsOf(app, viewAround("footer"))).toEqual(DUO_MARGINS);
      expect(sideMarginsOf(app, viewAround("fab"))).toEqual(DUO_MARGINS);
    },
  );

  test("with scrolls={false} the content takes the side insets", async () => {
    const app = await launchApp({ insets: DUO_INSETS });

    await app.renderInApp(
      <app.ui.ScreenLayout padding="standalone" scrolls={false}>
        <span data-testid="content" />
      </app.ui.ScreenLayout>,
    );

    expect(sideMarginsOf(app, viewAround("content"))).toEqual(DUO_MARGINS);
  });

  test('with scrolls="child" the child\'s content takes the side insets', async () => {
    const app = await launchApp({ insets: DUO_INSETS });
    const { List, read } = childReader(app);

    await app.renderInApp(
      <app.ui.ScreenLayout padding="standalone" scrolls="child">
        <List />
      </app.ui.ScreenLayout>,
    );

    expect(read()?.contentContainerStyle).toEqual(DUO_MARGINS);
  });

  test("a floating header's row takes the side insets while its band runs to the screen's edges", async () => {
    const app = await launchApp({ insets: { ...DUO_INSETS, left: 20 } });

    await app.renderInApp(
      <app.ui.ScreenLayout
        padding="standalone"
        headerMode="floating"
        header={
          <app.ui.ScrollHeader>
            <span data-testid="row" />
          </app.ui.ScrollHeader>
        }>
        <span />
      </app.ui.ScreenLayout>,
    );
    const band = screen.getByTestId("scroll-header-band");
    const headerLayer = band.parentElement?.parentElement;
    if (headerLayer === null || headerLayer === undefined) {
      throw new Error("no header layer");
    }

    expect(sideMarginsOf(app, headerLayer)).toEqual({ marginLeft: 20, marginRight: 84 });
    expect(app.styleOf(band)).toEqual(expect.objectContaining({ left: -20, right: -84 }));
  });

  test("the footer's fade and its keyboard layer run to the screen's edges", async () => {
    const app = await launchApp({ insets: { ...DUO_INSETS, left: 20 } });

    await app.renderInApp(
      <app.ui.ScreenLayout padding="standalone" footer={<span data-testid="footer" />}>
        <span />
      </app.ui.ScreenLayout>,
    );
    const layers = [...viewAround("footer").children].filter((layer) =>
      layer.className.startsWith("absolute inset-x-0"),
    );

    expect(layers).toHaveLength(2);
    for (const layer of layers) {
      expect(app.styleOf(layer)).toEqual(expect.objectContaining({ left: -20, right: -84 }));
    }
  });

  test.each(["flow", "floating"] as const)(
    "a sheet that runs under the status bar pads each slot by its own overlap, with a %s header",
    async (headerMode) => {
      // iOS centres the sheet, so it spans 8 to 385; the status bar starts at 393 - 84 = 309.
      const margins = await renderSheet(headerMode, { width: 377, height: TALL });

      expect(margins).toEqual(onEachSlot({ marginLeft: 0, marginRight: 76 }));
    },
  );

  test("a sheet pads by its overlap though React Native measures it at the window's edge", async () => {
    const app = await launchApp({ insets: DUO_INSETS });
    await app.renderInApp(
      <app.ui.ScreenLayout padding="sheet" header={<span data-testid="header" />}>
        <span />
      </app.ui.ScreenLayout>,
    );
    const sheet = sheetRuler();
    // Fabric measures from its own tree, which knows nothing of where iOS presents the sheet.
    app.placeInWindow(sheet, { x: 0, width: 377 });
    app.fireLayout(sheet, { width: 377, height: TALL });
    await app.settleMeasures();

    expect(sideMarginsOf(app, viewAround("header"))).toEqual({ marginLeft: 0, marginRight: 76 });
  });

  test("a sheet clear of the status bar takes no side inset, though the window has one", async () => {
    // Centred, the sheet spans 96.5 to 296.5, short of 309.
    const margins = await renderSheet("floating", { width: 200, height: TALL });

    expect(margins).toEqual(onEachSlot(NO_MARGINS));
  });

  // Above the 34 pt home indicator, a sheet 588 pt high starts 230 pt down, where the column ends.
  test.each([
    { name: "a short sheet", height: 400, expected: NO_MARGINS },
    { name: "a sheet that starts at the column's foot", height: 588, expected: NO_MARGINS },
    {
      name: "a sheet that starts a point above it",
      height: 589,
      expected: { marginLeft: 0, marginRight: 76 },
    },
  ])("$name pads by where it starts", async ({ height, expected }) => {
    const margins = await renderSheet("floating", { width: 377, height });

    expect(margins).toEqual(onEachSlot(expected));
  });

  test("a sheet takes the side inset once it grows up to the column, and drops it again", async () => {
    const app = await launchApp({ insets: DUO_INSETS });
    await app.renderInApp(
      <app.ui.ScreenLayout padding="sheet" header={<span data-testid="header" />}>
        <span />
      </app.ui.ScreenLayout>,
    );
    const marginsAt = (height: number) => {
      app.fireLayout(sheetRuler(), { width: 377, height });
      return sideMarginsOf(app, viewAround("header"));
    };

    expect(marginsAt(400)).toEqual(NO_MARGINS);
    expect(marginsAt(TALL)).toEqual({ marginLeft: 0, marginRight: 76 });
    expect(marginsAt(400)).toEqual(NO_MARGINS);
  });

  test("a short sheet takes the side inset while the keyboard lifts it to the column", async () => {
    const app = await launchApp({ insets: DUO_INSETS });
    await app.renderInApp(
      <app.ui.ScreenLayout padding="sheet" header={<span data-testid="header" />}>
        <span />
      </app.ui.ScreenLayout>,
    );
    app.fireLayout(sheetRuler(), { width: 377, height: 400 });
    const margins = () => sideMarginsOf(app, viewAround("header"));

    app.showKeyboard(336);
    expect(margins()).toEqual({ marginLeft: 0, marginRight: 76 });

    app.hideKeyboard();
    expect(margins()).toEqual(NO_MARGINS);
  });

  test("a short sheet of a phone with both sides inset keeps its overlap", async () => {
    // A phone on its side, whose insets mirror each other and hold no column.
    const margins = await renderSheet(
      "floating",
      { width: 377, height: 400 },
      { insets: { left: 59, right: 59, bottom: 21 } },
    );

    expect(margins).toEqual(onEachSlot({ marginLeft: 51, marginRight: 51 }));
  });

  test("a tall sheet on a phone without the column takes no side inset", async () => {
    const margins = await renderSheet(
      "floating",
      { width: 393, height: TALL },
      { insets: { top: 59, bottom: 34 } },
    );

    expect(margins).toEqual(onEachSlot(NO_MARGINS));
  });

  test("a sheet laid out before the side insets arrive pads by its overlap once they do", async () => {
    const app = await launchApp();
    const sheetScreen = (
      <app.ui.ScreenLayout padding="sheet" header={<span data-testid="header" />}>
        <span />
      </app.ui.ScreenLayout>
    );
    const { rerender } = await app.renderInApp(sheetScreen);
    app.fireLayout(sheetRuler(), { width: 377, height: TALL });

    app.setDeviceInsets(DUO_INSETS);
    // A new element of the same screen, so React renders it again rather than skip it.
    rerender(app.inProvider(cloneElement(sheetScreen)));

    expect(sideMarginsOf(app, viewAround("header"))).toEqual({ marginLeft: 0, marginRight: 76 });
  });

  test("a sheet takes no side inset until it is laid out", async () => {
    const margins = await renderSheet("floating");

    expect(margins).toEqual(onEachSlot(NO_MARGINS));
  });

  test("pager leaves its content edge to edge, as each step page takes the insets", async () => {
    const app = await launchApp({ insets: DUO_INSETS });

    await app.renderInApp(
      <app.ui.ScreenLayout padding="pager" scrolls={false}>
        <span data-testid="pages" />
      </app.ui.ScreenLayout>,
    );

    expect(sideMarginsOf(app, viewAround("pages"))).toEqual(NO_MARGINS);
  });
});

type ChildRead = () => ScreenScroll | undefined;

const renderChildScroll = async (
  headerMode: "flow" | "floating",
  scrollOffset?: SharedValue<number>,
): Promise<App & { read: ChildRead }> => {
  const app = await launchApp({ insets: { top: 59 } });
  const { List, read } = childReader(app);
  await app.renderInApp(
    <app.ui.ScreenLayout
      padding="sheet"
      scrolls="child"
      headerMode={headerMode}
      {...(scrollOffset === undefined ? {} : { scrollOffset })}
      header={
        headerMode === "floating" ? (
          <app.ui.ScrollHeader>
            <span data-testid="header" />
          </app.ui.ScrollHeader>
        ) : (
          <span data-testid="header" />
        )
      }>
      <List />
    </app.ui.ScreenLayout>,
  );
  return { ...app, read };
};

const childScroll = (read: ChildRead): ScreenScroll => {
  const current = read();
  if (current === undefined) {
    throw new Error("the child never read useScreenScroll");
  }
  return current;
};

/** What iOS does as the person drags the child scroll view to `y`, through the handler it took. */
const scrollChild = (read: ChildRead, y: number) => {
  act(() => {
    childScroll(read).onScroll(scrollEventAt(y));
  });
};

describe('ScreenLayout\'s floating header over scrolls="child"', () => {
  test("hands the child its measured height to reserve, and nothing before", async () => {
    const app = await renderChildScroll("floating");
    const headerLayer = screen.getByTestId("scroll-header-band").parentElement?.parentElement;
    if (headerLayer === null || headerLayer === undefined) {
      throw new Error("no header layer");
    }

    expect(childScroll(app.read).contentContainerStyle).toBeUndefined();

    app.fireLayout(headerLayer, { height: 60 });

    expect(childScroll(app.read).contentContainerStyle).toEqual({ paddingTop: 60 });
  });

  test("fades the band in as the child scrolls under it", async () => {
    const app = await renderChildScroll("floating");
    const band = screen.getByTestId("scroll-header-band");

    expect(app.styleOf(band).opacity).toBe(0);

    scrollChild(app.read, 24);

    expect(app.styleOf(band).opacity).toBe(1);
  });

  test("under a flow header reserves nothing and still feeds scrollOffset", async () => {
    const scrollOffset = (await launchApp()).makeMutable(0);
    const app = await renderChildScroll("flow", scrollOffset);

    expect(childScroll(app.read).contentContainerStyle).toBeUndefined();

    scrollChild(app.read, 120);

    expect(scrollOffset.get()).toBe(120);
  });
});

/**
 * A `scrolls="child"` screen under a floating header that draws one child scroll view after another
 * from a single `useScreenScroll`, as a Screen State and then its list do. `show` swaps them.
 */
const renderSwappingChild = async ({ isUnderNativeHeader = false } = {}) => {
  const app = await launchApp({ insets: { top: 59 } });
  const scrollOffset = app.makeMutable(0);
  const reads = vi.fn<(scroll: ScreenScroll, show: (next: "state" | "list") => void) => void>();

  function SwappingContent() {
    const scroll = app.ui.useScreenScroll();
    const [shown, setShown] = useState<"state" | "list">("state");
    reads(scroll, setShown);
    return <app.View key={shown} testID={shown} onLayout={scroll.onLayout} />;
  }

  await app.renderInApp(
    <app.headerShownContext value={isUnderNativeHeader}>
      <app.ui.ScreenLayout
        padding="sheet"
        scrolls="child"
        headerMode="floating"
        scrollOffset={scrollOffset}
        header={<app.ui.ScrollHeader />}>
        <SwappingContent />
      </app.ui.ScreenLayout>
    </app.headerShownContext>,
  );

  const layOut = (testID: "state" | "list", height = 700) => {
    app.fireLayout(screen.getByTestId(testID), { height });
  };
  layOut("state");

  return {
    scrollOffset,
    layOut,
    scroll: (y: number) => {
      scrollChild(() => reads.mock.lastCall?.[0], y);
    },
    show: (next: "state" | "list") => {
      act(() => {
        reads.mock.lastCall?.[1](next);
      });
      layOut(next);
    },
    bandOpacity: () => app.styleOf(screen.getByTestId("scroll-header-band")).opacity,
  };
};

describe('ScreenLayout\'s offset as scrolls="child" swaps its scroll view', () => {
  test("goes back to rest, with scrollOffset, as another scroll view mounts", async () => {
    const app = await renderSwappingChild();
    app.scroll(120);
    expect(app.bandOpacity()).toBe(1);

    app.show("list");

    expect(app.bandOpacity()).toBe(0);
    expect(app.scrollOffset.get()).toBe(0);
  });

  test("goes back to rest as the first scroll view returns", async () => {
    const app = await renderSwappingChild();
    app.show("list");
    app.scroll(120);

    app.show("state");

    expect(app.bandOpacity()).toBe(0);
    expect(app.scrollOffset.get()).toBe(0);
  });

  test("stays while the same scroll view is laid out again, as a resize does", async () => {
    const app = await renderSwappingChild();
    app.scroll(120);

    app.layOut("state", 300);

    expect(app.bandOpacity()).toBe(1);
    expect(app.scrollOffset.get()).toBe(120);
  });

  test("is left to iOS under a native header, where rest is below 0", async () => {
    const app = await renderSwappingChild({ isUnderNativeHeader: true });
    app.scroll(-91);

    app.show("list");

    expect(app.scrollOffset.get()).toBe(-91);
  });
});

describe("useScreenScroll", () => {
  test('throws outside a ScreenLayout with scrolls="child"', async () => {
    const { ui, renderInApp } = await launchApp();
    const List = () => {
      ui.useScreenScroll();
      return null;
    };

    await expect(
      renderInApp(
        <ui.ScreenLayout padding="sheet">
          <List />
        </ui.ScreenLayout>,
      ),
    ).rejects.toThrow(/useScreenScroll is used outside a ScreenLayout with scrolls="child"/);
  });
});

const renderScrollable = async (headerMode: "flow" | "floating") => {
  const app = await launchApp({ insets: { top: 59 } });
  const scrollRef = createRef<ScreenScrollRef>();
  const sizes: [number, number][] = [];
  await app.renderInApp(
    <app.ui.ScreenLayout
      padding="sheet"
      headerMode={headerMode}
      header={<span data-testid="header" />}
      scrollRef={scrollRef}
      onContentSizeChange={(width, height) => {
        sizes.push([width, height]);
      }}>
      <span />
    </app.ui.ScreenLayout>,
  );
  const scrollTo = (target: { y: number; animated?: boolean }) => {
    act(() => {
      scrollRef.current?.scrollTo(target);
    });
  };
  return { ...app, scrollTo, sizes };
};

describe("ScreenLayout's scrollRef", () => {
  test("lands a content point under a floating header's lower edge", async () => {
    const app = await renderScrollable("floating");
    app.fireLayout(viewAround("header"), { height: 60 });

    app.scrollTo({ y: 400, animated: false });

    expect(app.scrolledTo).toEqual([{ y: 340, animated: false }]);
  });

  test("lands a content point at the top under a flow header, and stops at the content's top", async () => {
    const app = await renderScrollable("flow");

    app.scrollTo({ y: 400 });
    app.scrollTo({ y: -20 });

    expect(app.scrolledTo).toEqual([{ y: 400 }, { y: 0 }]);
  });

  test("tells the app each content size", async () => {
    const app = await renderScrollable("floating");

    app.resizeContent(scrollView(), 1200);

    expect(app.sizes).toEqual([[app.windowSize.width, 1200]]);
  });
});
