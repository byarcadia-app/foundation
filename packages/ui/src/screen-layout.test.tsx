import { render, screen } from "@testing-library/react";
import { describe, expect, expectTypeOf, test } from "vite-plus/test";

import type { ScreenLayoutProps } from "#src/index.ts";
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
