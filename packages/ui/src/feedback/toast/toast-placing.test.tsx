import { cleanup, render, screen } from "@testing-library/react";
import { act, createContext, useContext, useState } from "react";
import type { ReactNode } from "react";
import { describe, expect, test } from "vite-plus/test";

import {
  alertLabels,
  createFakeGlassEffect,
  createFakeHaptics,
  createFakeRouter,
  createFakeSymbols,
} from "#test/app-modules.tsx";
import { launchApp } from "#test/session.tsx";

type App = Awaited<ReturnType<typeof launchApp>>;
type ToastProps = Pick<
  Parameters<App["ui"]["UiProviders"]>[0],
  "toastPlacement" | "toastInsets" | "focus"
>;

/** A home indicator's inset, and HeroUI's distance over it. */
const SAFE_BOTTOM = 34;
const GAP = 6;
const FOOTER_HEIGHT = 98;
const TOAST = { placement: "bottom", height: 72 } as const;

const FocusContext = createContext<boolean | undefined>(undefined);

/** expo-router's `useIsFocused`, which throws outside a route. */
const focus = {
  useIsFocused: (): boolean => {
    const isFocused = useContext(FocusContext);
    if (isFocused === undefined) {
      throw new Error("Couldn't find a focus context.");
    }
    return isFocused;
  },
};

/** A route of the app: mounted, and in front or not. */
function Route({ isFocused, children }: { isFocused: boolean; children: ReactNode }): ReactNode {
  return <FocusContext value={isFocused}>{children}</FocusContext>;
}

type LaunchOptions = {
  /** The home indicator's inset. */
  bottom?: number;
  /** Whether iOS draws Liquid Glass, and so floats a sheet. */
  hasGlass?: boolean;
};

/** Launches the app and answers how to draw its routes, with one toast up at the bottom. */
async function launch(
  props: ToastProps = { focus },
  { bottom = SAFE_BOTTOM, hasGlass = true }: LaunchOptions = {},
) {
  const app = await launchApp({ insets: { bottom } });
  const modules = {
    haptics: createFakeHaptics(),
    glassEffect: createFakeGlassEffect({ isComponentAvailable: hasGlass }),
    symbols: createFakeSymbols(),
    router: createFakeRouter(),
    headerShownContext: createContext(false),
    labels: alertLabels,
  };
  const inApp = (routes: ReactNode) => (
    <app.ui.UiProviders {...modules} toastPlacement="bottom" {...props}>
      {routes}
    </app.ui.UiProviders>
  );
  const view = render(inApp(null));
  await act(async () => {});
  return {
    app,
    show: (routes: ReactNode) => {
      view.rerender(inApp(routes));
    },
    /** How far over the window's bottom edge a bottom toast stands. */
    place: (): number => {
      const overlay = screen.getByTestId("toast-overlay");
      const area = overlay.firstElementChild;
      const padding = Number(app.styleOf(overlay).paddingBottom);
      return padding + Number(area === null ? 0 : (app.styleOf(area).marginBottom ?? 0));
    },
  };
}

const layFooter = (app: App, testID: string, height = FOOTER_HEIGHT): void => {
  const footer = screen.getByTestId(testID).parentElement;
  if (footer === null) {
    throw new Error("no footer");
  }
  app.fireLayout(footer, { height });
};

const roomOf = (testID: string): string | undefined =>
  screen.getByTestId(testID).dataset.insetBottom;

type FramedProps = {
  app: App;
  isFocused?: boolean;
  padding?: "standalone" | "tabbed" | "sheet";
  /** The `testID` of what stands in its footer; no footer without it. */
  footer?: string;
};

/** A route that holds one `ScreenLayout`, which scrolls as `<padding>-scroll`. */
function Framed({ app, isFocused = true, padding = "standalone", footer }: FramedProps): ReactNode {
  const { ScreenLayout } = app.ui;
  return (
    <Route isFocused={isFocused}>
      <ScreenLayout
        padding={padding}
        footer={footer === undefined ? undefined : <i data-testid={footer} />}
        testID={`${padding}-scroll`}>
        <p />
      </ScreenLayout>
    </Route>
  );
}

describe("where a toast stands", () => {
  test("over the end of the screen in front, its footer included", async () => {
    const { app, show, place } = await launch();
    app.setToasts(TOAST);

    show(<Framed app={app} />);
    expect(place()).toBe(SAFE_BOTTOM + GAP);

    show(<Framed app={app} footer="save" />);
    layFooter(app, "save");
    expect(place()).toBe(FOOTER_HEIGHT + GAP);
  });

  test("over a sheet as it opens and over the tab under it again as it closes", async () => {
    const { app, show, place } = await launch();
    const { SheetFrame } = app.ui;
    app.setToasts(TOAST);
    show([<Framed key="tab" app={app} padding="tabbed" footer="start" />]);
    layFooter(app, "start", 194);
    expect(place()).toBe(194 + GAP);

    show([
      <Framed key="tab" app={app} isFocused={false} padding="tabbed" footer="start" />,
      <Route key="sheet" isFocused>
        <SheetFrame>{null}</SheetFrame>
      </Route>,
    ]);
    expect(place()).toBe(SAFE_BOTTOM + GAP);

    show([<Framed key="tab" app={app} padding="tabbed" footer="start" />]);
    expect(place()).toBe(194 + GAP);
  });

  test("over the footer of a fitted sheet, which iOS ends above the home indicator", async () => {
    const { app, show, place } = await launch();
    const { SheetFrame } = app.ui;
    app.setToasts(TOAST);

    show(
      <Route isFocused>
        <SheetFrame fits="content" footer={<i data-testid="save" />}>
          {null}
        </SheetFrame>
      </Route>,
    );
    layFooter(app, "save", 80);

    expect(place()).toBe(80 + SAFE_BOTTOM + GAP);
  });

  test("where the next screen says, though the one before unmounts later", async () => {
    const { app, show, place } = await launch();
    app.setToasts(TOAST);
    show([<Framed key="first" app={app} footer="first" />]);
    layFooter(app, "first", 200);

    show([
      <Framed key="first" app={app} isFocused={false} footer="first" />,
      <Framed key="second" app={app} footer="second" />,
    ]);
    layFooter(app, "second", 120);
    expect(place()).toBe(120 + GAP);

    show([<Framed key="second" app={app} footer="second" />]);
    expect(place()).toBe(120 + GAP);
  });

  test("where the tab in front says, not one that stays mounted behind it", async () => {
    const { app, show, place } = await launch();
    app.setToasts(TOAST);
    show([
      <Framed key="tall" app={app} padding="tabbed" footer="tall" />,
      <Framed key="plain" app={app} isFocused={false} padding="tabbed" />,
    ]);
    layFooter(app, "tall", 200);
    expect(place()).toBe(200 + GAP);

    show([
      <Framed key="tall" app={app} isFocused={false} padding="tabbed" footer="tall" />,
      <Framed key="plain" app={app} padding="tabbed" />,
    ]);
    // The footer of the tab behind lays out again, as Dynamic Type changes.
    layFooter(app, "tall", 240);

    expect(place()).toBe(SAFE_BOTTOM + GAP);
  });

  test("over a screen above the routes, where the router's hook throws", async () => {
    const { app, show, place } = await launch();
    const { ScreenLayout } = app.ui;
    app.setToasts(TOAST);

    show(
      <ScreenLayout padding="standalone" footer={<i data-testid="retry" />}>
        {null}
      </ScreenLayout>,
    );
    layFooter(app, "retry");

    expect(place()).toBe(FOOTER_HEIGHT + GAP);
  });

  test("at the app's own inset on a screen with no frame of the Package", async () => {
    const { app, show, place } = await launch({ focus, toastInsets: { bottom: 90, left: 20 } });
    app.setToasts(TOAST);

    show(<Route isFocused>{null}</Route>);

    expect(place()).toBe(90);
    expect(app.renderedProviderConfigs.at(-1)?.toast).toMatchObject({
      insets: { bottom: 0, left: 20 },
    });
  });

  test("moves with an animation while it is up, with no new config for HeroUI", async () => {
    const { app, show } = await launch();
    app.setToasts(TOAST);
    show(<Framed app={app} footer="save" />);
    const configs = app.renderedProviderConfigs.length;

    layFooter(app, "save");

    expect(app.startedAnimations.at(-1)).toMatchObject({
      kind: "timing",
      target: FOOTER_HEIGHT + GAP,
    });
    expect(app.renderedProviderConfigs).toHaveLength(configs);
  });

  test("leaves a toast at the top where it is", async () => {
    const { app, show } = await launch();
    app.setToasts({ placement: "top", height: 72 });
    show(<Framed app={app} footer="save" />);
    layFooter(app, "save");

    const overlay = screen.getByTestId("toast-overlay");
    const area = overlay.firstElementChild;
    expect(app.styleOf(overlay).paddingTop).toBeUndefined();
    expect(area === null ? null : app.styleOf(area)).toEqual({
      flex: 1,
      marginBottom: FOOTER_HEIGHT + GAP,
    });
    expect(roomOf("standalone-scroll")).toBeUndefined();
  });

  test("where the app's toastInsets say while the app hands over no focus", async () => {
    const { app, show, place } = await launch({ toastInsets: { bottom: 90 } });
    app.setToasts(TOAST);

    show(<Framed app={app} footer="save" />);
    layFooter(app, "save");

    expect(place()).toBe(90);
    expect(app.renderedProviderConfigs.at(-1)).toEqual({
      toast: { defaultProps: { placement: "bottom" }, insets: { bottom: 90 } },
    });
    expect(roomOf("standalone-scroll")).toBeUndefined();
  });
});

describe("the slots and pages of the Package", () => {
  test("a toast stands over the fab of a sheet", async () => {
    const { app, show, place } = await launch();
    const { ScreenLayout } = app.ui;
    app.setToasts(TOAST);
    show(
      <Route isFocused>
        <ScreenLayout padding="sheet" fab={<i data-testid="add" />} testID="sheet-scroll">
          {null}
        </ScreenLayout>
      </Route>,
    );
    const fab = screen.getByTestId("add").parentElement;
    const probe = fab?.previousElementSibling;
    if (!(fab instanceof HTMLElement) || !(probe instanceof HTMLElement)) {
      throw new Error("no fab");
    }

    app.placeInWindow(probe, { y: 0, height: 800 });
    app.placeInWindow(fab, { y: 690, height: 44 });
    app.fireLayout(fab, { height: 44 });

    expect(place()).toBe(110 + GAP);
    // The room counts from the end of the sheet, so the last row clears the lifted toast.
    expect(roomOf("sheet-scroll")).toBe(String(TOAST.height + 16 + 110 - SAFE_BOTTOM));
  });

  test("a toast stands over the page of a pager that shows, not the one beside it", async () => {
    const { app, show, place } = await launch();
    const { SwipePager } = app.ui;
    app.setToasts(TOAST);
    const pagerAt = (page: number) => (
      <Route isFocused>
        <SwipePager testID="pager" page={page} onPageChange={() => {}}>
          <Framed app={app} footer="short" />
          <Framed app={app} footer="tall" />
        </SwipePager>
      </Route>
    );
    show(pagerAt(0));
    app.fireLayout(screen.getByTestId("pager"), { width: 402, height: 800 });
    layFooter(app, "short", 100);
    layFooter(app, "tall", 300);
    expect(place()).toBe(100 + GAP);

    show(pagerAt(1));
    expect(place()).toBe(300 + GAP);
  });
});

describe("useToastAnchor", () => {
  test("keeps a toast over a pinned button while the button is there", async () => {
    const { app, show, place } = await launch();
    const { ScreenLayout, useToastAnchor } = app.ui;
    function Pinned() {
      const anchor = useToastAnchor();
      const [isPinned, setIsPinned] = useState(true);
      return (
        <>
          {isPinned ? (
            <app.View {...anchor} testID="pinned">
              {null}
            </app.View>
          ) : null}
          <button type="button" aria-label="unpin" onClick={() => setIsPinned(false)} />
        </>
      );
    }
    app.setToasts(TOAST);
    show(
      <Route isFocused>
        <ScreenLayout padding="standalone">{null}</ScreenLayout>
        <Pinned />
      </Route>,
    );

    app.placeInWindow(screen.getByTestId("pinned"), { y: app.windowSize.height - 128, height: 48 });
    app.fireLayout(screen.getByTestId("pinned"), { height: 48 });
    expect(place()).toBe(128 + GAP);

    act(() => {
      screen.getByRole("button", { name: "unpin" }).click();
    });
    expect(place()).toBe(SAFE_BOTTOM + GAP);
  });

  test("measures a button in a fitted sheet against the sheet", async () => {
    const { app, show, place } = await launch();
    const { SheetFrame, useToastAnchor } = app.ui;
    function Pinned() {
      return (
        <app.View {...useToastAnchor()} testID="pinned">
          {null}
        </app.View>
      );
    }
    app.setToasts(TOAST);
    show(
      <Route isFocused>
        <SheetFrame fits="content" testID="frame">
          <Pinned />
        </SheetFrame>
      </Route>,
    );

    app.placeInWindow(screen.getByTestId("frame"), { y: 0, height: 300 });
    app.placeInWindow(screen.getByTestId("pinned"), { y: 236, height: 48 });
    app.fireLayout(screen.getByTestId("pinned"), { height: 48 });

    expect(place()).toBe(300 - 236 + SAFE_BOTTOM + GAP);
  });

  test.each([
    ["fits to its content", { fits: "content" }, SAFE_BOTTOM],
    ["the content fills", {}, 0],
  ] as const)(
    "measures the button again as iOS resizes a sheet that %s",
    async (_, props, below) => {
      const { app, show, place } = await launch();
      const { SheetFrame, useToastAnchor } = app.ui;
      function Pinned() {
        return (
          <app.View {...useToastAnchor()} testID="pinned">
            {null}
          </app.View>
        );
      }
      app.setToasts(TOAST);
      show(
        <Route isFocused>
          <SheetFrame {...props} testID="frame">
            <Pinned />
          </SheetFrame>
        </Route>,
      );
      const frame = screen.getByTestId("frame");
      app.placeInWindow(frame, { y: 0, height: 700 });
      app.placeInWindow(screen.getByTestId("pinned"), { y: 236, height: 48 });
      app.fireLayout(frame, { height: 700 });

      app.placeInWindow(frame, { y: 0, height: 300 });
      app.fireLayout(frame, { height: 300 });

      expect(place()).toBe(300 - 236 + below + GAP);
    },
  );
});

describe("the room under a toast", () => {
  const ROOM = String(TOAST.height + 16);

  test("comes under the content of the screen in front and goes with the toast", async () => {
    const { app, show } = await launch();
    show([
      <Framed key="behind" app={app} isFocused={false} padding="tabbed" />,
      <Framed key="front" app={app} padding="sheet" />,
    ]);
    expect(roomOf("sheet-scroll")).toBeUndefined();

    app.setToasts(TOAST);
    expect(roomOf("sheet-scroll")).toBe(ROOM);
    expect(roomOf("tabbed-scroll")).toBeUndefined();

    app.setToasts();
    expect(roomOf("sheet-scroll")).toBeUndefined();
  });

  test("reaches a child scroll view, a fitted sheet and a scroll view of the app's own", async () => {
    const { app, show } = await launch();
    const { ScreenLayout, SheetFrame, useScreenScroll, useToastRoom } = app.ui;
    function List() {
      return <i data-testid="list" data-inset-bottom={useScreenScroll().contentInset?.bottom} />;
    }
    function Own() {
      return <i data-testid="own" data-inset-bottom={useToastRoom()} />;
    }
    app.setToasts(TOAST, { placement: "bottom", height: 120 });

    show(
      <Route isFocused>
        <ScreenLayout padding="standalone" scrolls="child">
          <List />
        </ScreenLayout>
        <SheetFrame>
          <Own />
        </SheetFrame>
        <SheetFrame fits="content">{null}</SheetFrame>
      </Route>,
    );

    expect(roomOf("list")).toBe("136");
    expect(roomOf("own")).toBe("136");
    expect(roomOf("native-scroll-view")).toBe("136");
  });
});

type Box = { top: number; bottom: number };

const endingAt = (app: App, overEdge: number, top = 200): Box => ({
  top,
  bottom: app.windowSize.height - overEdge,
});

const between = ({ top, bottom }: Box) => ({ y: top, height: bottom - top });

/**
 * Lays the content out in a screen as tall as the window, where it stands with no toast, and answers
 * how far it is lifted.
 */
const layContent = (app: App, box: Box, isWrapped = false): (() => number) => {
  const content = screen.getByTestId("content");
  const outer = isWrapped ? screen.getByTestId("wrapper") : content;
  const holder = outer.parentElement;
  if (holder === null) {
    throw new Error("no content view");
  }
  const { height } = app.windowSize;
  app.placeInWindow(holder, { y: 0, height });
  app.placeInWindow(outer, { y: 16, height: height - 82 });
  app.placeInWindow(content, between(box));
  return () => {
    // Of two views around the content, the scroll view or the one that holds it is the one that moves.
    const moves = [holder, holder.parentElement ?? holder].flatMap((view) => {
      const { transform } = app.styleOf(view);
      return Array.isArray(transform) ? transform : [];
    });
    const [move] = moves;
    const moved: unknown = move === undefined ? 0 : Object.values(move)[0];
    return 0 - Number(moved);
  };
};

describe("centred content a toast would cover", () => {
  /** How far over the window's bottom edge content ends clear of the toast. */
  const LINE = SAFE_BOTTOM + TOAST.height + 16;

  /** Where content that changed under a toast ends over the edge and starts, and its lift then. */
  type Grown = { overEdge: number; top?: number; lifted: number };

  type CentredProps = { app: App; scrolls: boolean; isWrapped?: boolean; padding?: "sheet" };

  function Centred({ app, scrolls, isWrapped = false, padding }: CentredProps): ReactNode {
    const { ScreenLayout } = app.ui;
    const content = <app.View testID="content">{null}</app.View>;
    return (
      <Route isFocused>
        <ScreenLayout padding={padding ?? "standalone"} {...(scrolls ? {} : { scrolls: false })}>
          {isWrapped ? <app.View testID="wrapper">{content}</app.View> : content}
        </ScreenLayout>
      </Route>
    );
  }

  test.each([
    ["a screen that does not scroll", false, false],
    ["a screen that scrolls", true, false],
    ["a wrapper that fills a screen that does not scroll", false, true],
    ["a wrapper that fills a screen that scrolls", true, true],
  ])("ends clear of it in %s, and goes back as it leaves", async (_, scrolls, isWrapped) => {
    const { app, show } = await launch();
    show(<Centred app={app} scrolls={scrolls} isWrapped={isWrapped} />);
    const lift = layContent(app, endingAt(app, 80), isWrapped);
    expect(lift()).toBe(0);

    app.setToasts(TOAST);
    expect(lift()).toBe(LINE - 80);
    expect(app.startedAnimations.at(-1)).toMatchObject({ kind: "timing", target: LINE - 80 });

    app.setToasts();
    expect(lift()).toBe(0);
  });

  test("moves as far as a taller toast asks, counted from where it stood", async () => {
    const { app, show } = await launch();
    show(<Centred app={app} scrolls={false} />);
    const lift = layContent(app, endingAt(app, 80));

    app.setToasts(TOAST);
    app.setToasts(TOAST, { placement: "bottom", height: 100 });

    expect(lift()).toBe(LINE + 28 - 80);
  });

  test.each([
    ["rises further as it grows under the toast", { overEdge: 50, lifted: LINE - 50 }],
    ["goes back as it grows to fill the screen", { overEdge: 50, top: 20, lifted: 0 }],
    ["goes back as it shrinks clear of the toast", { overEdge: 200, lifted: 0 }],
  ])("%s", async (_, { overEdge, top = 200, lifted }: Grown) => {
    for (const scrolls of [false, true]) {
      const { app, show } = await launch();
      show(<Centred app={app} scrolls={scrolls} />);
      const lift = layContent(app, endingAt(app, 80));
      app.setToasts(TOAST);

      layContent(app, endingAt(app, overEdge, top));
      show(<Centred app={app} scrolls={scrolls} />);

      expect(lift()).toBe(lifted);
      cleanup();
    }
  });

  test.each([
    ["ends clear of the toast", 200, 200],
    ["fills the screen", 16, 66],
    ["leaves less height over it than it needs", 40, 80],
  ])("stays where it %s", async (_, top, overEdge) => {
    const { app, show } = await launch();
    for (const scrolls of [false, true]) {
      app.setToasts();
      show(<Centred key={String(scrolls)} app={app} scrolls={scrolls} />);
      const lift = layContent(app, endingAt(app, overEdge, top));

      app.setToasts(TOAST);

      expect(lift()).toBe(0);
    }
  });

  test("stays under a toast that stands over a button pinned in it", async () => {
    const { app, show, place } = await launch();
    const { ScreenLayout, useToastAnchor } = app.ui;
    function Pinned() {
      return (
        <app.View {...useToastAnchor()} testID="content">
          {null}
        </app.View>
      );
    }
    show(
      <Route isFocused>
        <ScreenLayout padding="standalone" scrolls={false}>
          <Pinned />
        </ScreenLayout>
      </Route>,
    );
    const lift = layContent(app, endingAt(app, 80, 600));
    app.fireLayout(screen.getByTestId("content"), { height: 48 });

    app.setToasts(TOAST);

    expect(place()).toBe(app.windowSize.height - 600 + GAP);
    expect(lift()).toBe(0);
  });
});

const SCREEN_HEIGHT = 800;
const WIDTH = 393;

type SheetProps = { app: App; children: ReactNode; footer?: ReactNode };

/** The views of react-native-screens: the sheet, as iOS sizes it, and what it holds. */
function Sheet({ app, children, footer }: SheetProps): ReactNode {
  const { ScreenLayout } = app.ui;
  return (
    <Route isFocused>
      <div data-testid="sheet" data-native-tag="RN:RNSModalScreen">
        <div data-testid="held" data-native-tag="RN:RNSScreenContentWrapper">
          <ScreenLayout padding="sheet" scrolls={false} footer={footer} testID="screen">
            {children}
          </ScreenLayout>
        </div>
      </div>
    </Route>
  );
}

/** iOS lays the sheet out `sheet` tall, with what it holds `held` tall. */
const laySheet = (app: App, { sheet, held }: { sheet: number; held: number }): void => {
  const probe = screen.getByTestId("screen").nextElementSibling;
  if (probe === null) {
    throw new Error("no view that spans the sheet");
  }
  app.placeInWindow(screen.getByTestId("sheet"), { width: WIDTH, height: sheet });
  app.placeInWindow(screen.getByTestId("held"), { width: WIDTH, height: held });
  app.placeInWindow(probe, { width: WIDTH, height: held });
  app.fireLayout(probe, { width: WIDTH, height: held });
};

/** Opens a sheet with a button pinned 144 pt under its top, and one toast up. */
async function openPinned(props?: LaunchOptions) {
  const opened = await launch({ focus }, props);
  const { app, show } = opened;
  const { useToastAnchor } = app.ui;
  function Pinned() {
    return (
      <app.View {...useToastAnchor()} testID="pinned">
        {null}
      </app.View>
    );
  }
  app.setToasts(TOAST);
  show(
    <Sheet app={app}>
      <Pinned />
    </Sheet>,
  );
  app.placeInWindow(screen.getByTestId("pinned"), { y: 144, height: 50 });
  return opened;
}

describe("a toast over the sheet of a ScreenLayout", () => {
  test("stands over a button pinned in a fitted one, with the inset iOS adds below", async () => {
    const { app, place } = await openPinned({ hasGlass: false });

    laySheet(app, { sheet: SCREEN_HEIGHT, held: 260 });

    expect(place()).toBe(260 - 144 + SAFE_BOTTOM + GAP);
  });

  test("with no home indicator it counts from the sheet's own end", async () => {
    const { app, place } = await openPinned({ hasGlass: false, bottom: 0 });

    laySheet(app, { sheet: SCREEN_HEIGHT, held: 226 });

    expect(place()).toBe(226 - 144 + GAP);
  });

  test("where iOS floats the sheet, it follows the button as iOS draws it", async () => {
    const { app, place } = await openPinned();

    laySheet(app, { sheet: SCREEN_HEIGHT, held: 260 });

    const scale = (WIDTH - 16) / WIDTH;
    expect(place()).toBeCloseTo(8 + (260 - 144 + SAFE_BOTTOM) * scale + GAP, 6);
  });

  test("a sheet iOS docks near its tallest counts with no float", async () => {
    const { app, place } = await openPinned();
    const held = app.windowSize.height - 8 - SAFE_BOTTOM - 10;

    laySheet(app, { sheet: held + SAFE_BOTTOM, held });

    expect(place()).toBe(held - 144 + SAFE_BOTTOM + GAP);
  });

  test("stays fitted as its content grows to where the sheet ended", async () => {
    const { app, place } = await openPinned({ hasGlass: false });

    laySheet(app, { sheet: SCREEN_HEIGHT, held: 226 });
    laySheet(app, { sheet: 260, held: 260 });

    expect(place()).toBe(260 - 144 + SAFE_BOTTOM + GAP);
  });

  test("one that fills its detent counts to the window's edge, again as iOS resizes it", async () => {
    const { app, place } = await openPinned();
    laySheet(app, { sheet: SCREEN_HEIGHT, held: SCREEN_HEIGHT });

    laySheet(app, { sheet: 500, held: 500 });

    expect(place()).toBe(500 - 144 + GAP);
  });

  test("stands over the footer of a fitted one", async () => {
    const { app, show, place } = await launch({ focus }, { hasGlass: false });
    app.setToasts(TOAST);
    show(
      <Sheet app={app} footer={<i data-testid="save" />}>
        {null}
      </Sheet>,
    );

    laySheet(app, { sheet: 294, held: 260 });
    layFooter(app, "save", 100);

    expect(place()).toBe(100 + SAFE_BOTTOM + GAP);
  });

  test("lifts no content of a fitted one, which gives the sheet its height", async () => {
    const { app, show } = await launch();
    show(
      <Sheet app={app}>
        <app.View testID="content">{null}</app.View>
      </Sheet>,
    );
    laySheet(app, { sheet: 294, held: 260 });
    const lift = layContent(app, { top: 120, bottom: 230 });
    app.placeInWindow(screen.getByTestId("screen"), { height: 260 });

    app.setToasts(TOAST);

    expect(lift()).toBe(0);
  });
});

const stateIn = (app: App): ReactNode => (
  <app.ui.ScreenState>
    <app.View testID="button">{null}</app.View>
  </app.ui.ScreenState>
);

describe("the parts of a ScreenState a toast would cover", () => {
  /** How far over the window's bottom edge the parts end clear of the toast. */
  const LINE = SAFE_BOTTOM + TOAST.height + 16;

  type StateBoxes = {
    app: App;
    /** The state's scroll view. */
    frame: Box;
    /** Where the last part ends with no toast, and the first one starts. */
    button: Box;
    /** How tall the parts and their padding are, where that is more than the scroll view. */
    content?: number;
    /** How far under the scroll view's top its content rests. */
    inset?: number;
  };

  /** Lays the state out and answers how far its parts rise inside it. */
  const layState = ({ app, frame, button, content, inset = 0 }: StateBoxes): (() => number) => {
    const part = screen.getByTestId("button");
    const parts = part.parentElement;
    const state = parts?.closest("[data-testid='native-scroll-view']");
    if (!(parts instanceof HTMLElement) || !(state instanceof HTMLElement)) {
      throw new Error("no state");
    }
    app.placeInWindow(state, between(frame));
    const held = {
      y: frame.top + inset,
      height: Math.max(content ?? 0, frame.bottom - frame.top),
    };
    app.placeInWindow(parts.parentElement ?? parts, held);
    app.placeInWindow(parts, held);
    app.placeInWindow(part, between(button));
    return () => {
      const { transform } = app.styleOf(parts);
      const [move]: unknown[] = Array.isArray(transform) ? transform : [];
      return move instanceof Object ? 0 - Number(Object.values(move)[0]) : 0;
    };
  };

  type Scrolls = true | false | "child";

  const screenOf = (app: App, scrolls: Scrolls, state: ReactNode = stateIn(app)): ReactNode => (
    <Route isFocused>
      <app.ui.ScreenLayout padding="standalone" {...(scrolls === true ? {} : { scrolls })}>
        {state}
      </app.ui.ScreenLayout>
    </Route>
  );

  test.each<[string, Scrolls]>([
    ["a screen that does not scroll", false],
    ["a screen that scrolls", true],
    ['a screen with scrolls="child"', "child"],
  ])("rise clear of it in %s, and go back as it leaves", async (_, scrolls) => {
    const { app, show } = await launch();
    show(screenOf(app, scrolls));
    const frame = endingAt(app, 0, 0);
    const rise = layState({ app, frame, button: endingAt(app, 80) });
    expect(rise()).toBe(0);

    app.setToasts(TOAST);
    expect(rise()).toBe(LINE - 80);
    expect(roomOf("native-scroll-view")).toBeUndefined();
    expect(app.startedAnimations.at(-1)).toMatchObject({ kind: "timing", target: LINE - 80 });

    app.setToasts();
    expect(rise()).toBe(0);
  });

  test("rise as a state comes under a toast that is up, as when the last row is deleted", async () => {
    const { app, show } = await launch();
    app.setToasts(TOAST);
    show(screenOf(app, "child"));
    const rise = layState({ app, frame: endingAt(app, 0, 0), button: endingAt(app, 80) });

    const parts = screen.getByTestId("button").parentElement;
    if (parts === null) {
      throw new Error("no parts");
    }
    act(() => {
      app.fireLayout(parts, {});
    });

    expect(rise()).toBe(LINE - 80);
  });

  test("rise from where they rest under an inset iOS adds over them", async () => {
    const { app, show } = await launch();
    show(screenOf(app, "child"));
    const frame = endingAt(app, 0, 0);
    const rise = layState({ app, frame, button: endingAt(app, 80), inset: 62 });

    app.setToasts(TOAST);

    expect(rise()).toBe(LINE - 80);
  });

  test("stay where they end clear of the toast", async () => {
    const { app, show } = await launch();
    show(screenOf(app, "child"));
    const rise = layState({ app, frame: endingAt(app, 0, 0), button: endingAt(app, 200) });

    app.setToasts(TOAST);

    expect(rise()).toBe(0);
    expect(roomOf("native-scroll-view")).toBeUndefined();
  });

  test.each<[string, Scrolls, string | undefined]>([
    [
      "the state scrolls them clear with nothing around it that scrolls",
      "child",
      String(LINE - 30),
    ],
    ["the scroll view around the state does", true, undefined],
  ])("taller than the room left, %s", async (_, scrolls, room) => {
    const { app, show } = await launch();
    const list = <div data-native-tag="RN:RCTScrollView">{stateIn(app)}</div>;
    show(screenOf(app, scrolls, scrolls === true ? list : undefined));
    const rise = layState({
      app,
      frame: endingAt(app, 0, 0),
      button: endingAt(app, 30, 24),
    });

    app.setToasts(TOAST);
    expect(rise()).toBe(0);
    expect(roomOf("native-scroll-view")).toBe(room);

    app.setToasts();
    expect(roomOf("native-scroll-view")).toBeUndefined();
  });

  test("taller than the state, they scroll clear on top of the inset iOS adds", async () => {
    const { app, show } = await launch();
    show(screenOf(app, "child"));
    const { height } = app.windowSize;
    layState({
      app,
      frame: endingAt(app, 0, 0),
      button: { top: 24, bottom: height + 76 },
      content: height + 100,
    });

    app.setToasts(TOAST);

    expect(roomOf("native-scroll-view")).toBe(String(LINE - 24 - SAFE_BOTTOM));
  });

  test("rise no further than the screen already lifts them", async () => {
    const { app, show } = await launch();
    show(screenOf(app, false));
    const frame = endingAt(app, 60, 300);
    const rise = layState({ app, frame, button: endingAt(app, 84, 324) });
    const held = screen.getByTestId("native-scroll-view").parentElement;
    if (held === null) {
      throw new Error("no content view");
    }
    app.placeInWindow(held, { y: 0, height: app.windowSize.height });

    app.setToasts(TOAST);

    // The screen lifts the state until its end is clear, which is more than its last part needs.
    expect(app.styleOf(held).transform).toEqual([{ translateY: 60 - LINE }]);
    expect(rise()).toBe(0);
    expect(roomOf("native-scroll-view")).toBeUndefined();
  });

  test("rise by what a lift of the screen leaves covered", async () => {
    const { app, show } = await launch();
    show(screenOf(app, false));
    const rise = layState({
      app,
      frame: endingAt(app, 100, 300),
      button: endingAt(app, 110, 450),
    });
    const held = screen.getByTestId("native-scroll-view").parentElement;
    if (held === null) {
      throw new Error("no content view");
    }
    app.placeInWindow(held, { y: 0, height: app.windowSize.height });

    app.setToasts(TOAST);

    // Both ask for a lift, and the screen's alone is enough.
    expect(app.styleOf(held).transform).toEqual([{ translateY: 100 - LINE }]);
    expect(rise()).toBe(0);
    expect(roomOf("native-scroll-view")).toBeUndefined();
  });

  test("rise as far after the list around them has scrolled", async () => {
    const { app, show } = await launch();
    const list = (
      <div data-native-tag="RN:RCTScrollView">
        <div data-testid="rows">{stateIn(app)}</div>
      </div>
    );
    show(screenOf(app, "child", list));
    const rows = screen.getByTestId("rows");
    app.placeInWindow(rows, { y: 0, height: app.windowSize.height });
    const rise = layState({ app, frame: endingAt(app, 0, 0), button: endingAt(app, 80) });
    app.setToasts(TOAST);
    expect(rise()).toBe(LINE - 80);

    app.placeInWindow(rows, { y: -30, height: app.windowSize.height });
    layState({ app, frame: endingAt(app, 30, -30), button: endingAt(app, 110, 170) });
    show(
      screenOf(app, "child", <div data-native-tag="RN:RCTScrollView">{list.props.children}</div>),
    );

    expect(rise()).toBe(LINE - 80);
  });

  test("keep an inset of the app's own beside the room", async () => {
    const { app, show } = await launch();
    const state = (
      <app.ui.ScreenState contentInset={{ top: 8, bottom: 4 }}>
        <app.View testID="button">{null}</app.View>
      </app.ui.ScreenState>
    );
    show(screenOf(app, "child", state));
    layState({ app, frame: endingAt(app, 0, 0), button: endingAt(app, 30, 24) });
    expect(roomOf("native-scroll-view")).toBe("4");

    app.setToasts(TOAST);

    expect(roomOf("native-scroll-view")).toBe(String(LINE - 30));
  });
});
