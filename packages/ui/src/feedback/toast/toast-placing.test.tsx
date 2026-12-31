import { render, screen } from "@testing-library/react";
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

/** Launches the app and answers how to draw its routes, with one toast up at the bottom. */
async function launch(props: ToastProps = { focus }) {
  const app = await launchApp({ insets: { bottom: SAFE_BOTTOM } });
  const modules = {
    haptics: createFakeHaptics(),
    glassEffect: createFakeGlassEffect(),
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
