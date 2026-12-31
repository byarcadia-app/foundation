import { screen } from "@testing-library/react";
import { cloneElement } from "react";
import { afterEach, describe, expect, expectTypeOf, test, vi } from "vite-plus/test";

import type { SheetFrameProps } from "#src/index.ts";
import { launchApp } from "#test/session.tsx";

type App = Awaited<ReturnType<typeof launchApp>>;

/** iPhone Duo's insets: the status bar and the Dynamic Island run down the trailing edge. */
const DUO_INSETS = { top: 0, right: 84, bottom: 34, left: 0 };

/** iOS centres a sheet 377 pt wide in the window's 393: 76 pt of the 84 pt inset lie over it. */
const DUO_WIDTH = 377;
const DUO_SIDES = { paddingLeft: 0, paddingRight: 76 };
const NO_SIDES = { paddingLeft: 0, paddingRight: 0 };

const frame = (): Element => screen.getByTestId("frame");

const sidesOf = (app: App) => {
  const { paddingLeft, paddingRight } = app.styleOf(frame());
  return { paddingLeft, paddingRight };
};

const classesAround = (testID: string): string[] =>
  (screen.getByTestId(testID).parentElement?.className ?? "").split(" ");

/** A frame of each fit on iPhone Duo, before iOS lays it out. */
const renderFrame = async (fits: "sheet" | "content", insets = DUO_INSETS): Promise<App> => {
  const app = await launchApp({ insets });
  await app.renderInApp(
    <app.ui.SheetFrame fits={fits} testID="frame">
      <span data-testid="content" />
    </app.ui.SheetFrame>,
  );
  return app;
};

describe("SheetFrame", () => {
  test("fills the sheet by default and leaves the scroll view to its child", async () => {
    const app = await launchApp({ insets: DUO_INSETS });

    await app.renderInApp(
      <app.ui.SheetFrame testID="frame">
        <span data-testid="content" />
      </app.ui.SheetFrame>,
    );

    expect(frame().className).toBe("flex-1");
    expect(screen.getByTestId("content").parentElement).toBe(frame());
    expect(screen.queryByTestId("native-scroll-view")).toBeNull();
  });

  test("fitted, the content scrolls and the footer stays out of the scroll view", async () => {
    const { ui, renderInApp } = await launchApp();

    await renderInApp(
      <ui.SheetFrame fits="content" testID="frame" footer={<span data-testid="footer" />}>
        <span data-testid="content" />
      </ui.SheetFrame>,
    );
    const scrollView = screen.getByTestId("native-scroll-view");

    expect(scrollView.contains(screen.getByTestId("content"))).toBe(true);
    expect(scrollView.contains(screen.getByTestId("footer"))).toBe(false);
    // react-native-screens stretches a scroll view that is the sheet's own child.
    expect(scrollView.parentElement).not.toBe(frame());
    expect(frame().contains(scrollView)).toBe(true);
    expect(scrollView.dataset.keyboardShouldPersistTaps).toBe("handled");
  });

  test.each([undefined, null, false])("a footer of %s draws no footer", async (footer) => {
    const { ui, renderInApp } = await launchApp();

    await renderInApp(
      <ui.SheetFrame fits="content" testID="frame" footer={footer}>
        <span />
      </ui.SheetFrame>,
    );

    expect(frame().children).toHaveLength(1);
  });

  test("fitted, an app's classes join the content's and the footer's", async () => {
    const { ui, renderInApp } = await launchApp();

    await renderInApp(
      <ui.SheetFrame
        fits="content"
        contentContainerClassName="px-6"
        footerClassName="pb-2"
        footer={<span data-testid="footer" />}>
        <span data-testid="content" />
      </ui.SheetFrame>,
    );

    expect(classesAround("content")).toEqual(expect.arrayContaining(["gap-6", "pt-4", "px-6"]));
    expect(classesAround("footer")).toEqual(expect.arrayContaining(["px-4", "pt-4", "pb-2"]));
  });

  test("fitted, the content starts under the native bar", async () => {
    const app = await launchApp();

    await app.renderInApp(
      <app.ui.SheetFrame fits="content" barHeight={56} testID="frame">
        <span />
      </app.ui.SheetFrame>,
    );

    expect(app.styleOf(frame()).paddingTop).toBe(56);
  });

  test("only a fitted sheet takes a bar's height, a footer and classes", () => {
    expectTypeOf<{
      children: null;
      fits: "content";
      barHeight: 56;
      footer: null;
    }>().toExtend<SheetFrameProps>();
    expectTypeOf<{ children: null; footer: null }>().not.toExtend<SheetFrameProps>();
    expectTypeOf<{
      children: null;
      fits: "sheet";
      barHeight: 56;
    }>().not.toExtend<SheetFrameProps>();
  });
});

describe("the height of a fitted SheetFrame", () => {
  test.each([
    { name: "a home indicator and a status bar", insets: { top: 59, bottom: 34 }, expected: 759 },
    { name: "iPhone Duo, with no top inset", insets: DUO_INSETS, expected: 810 },
  ])("ends at the tallest sheet of $name", async ({ insets, expected }) => {
    const app = await launchApp({ insets });

    await app.renderInApp(
      <app.ui.SheetFrame fits="content" testID="frame">
        <span />
      </app.ui.SheetFrame>,
    );

    expect(app.styleOf(frame()).maxHeight).toBe(expected);
  });

  test("ends above the keyboard while it is up", async () => {
    const app = await renderFrame("content", { top: 59, right: 0, bottom: 34, left: 0 });

    app.showKeyboard(336);
    expect(app.styleOf(frame()).maxHeight).toBe(852 - 59 - 336);

    app.hideKeyboard();
    expect(app.styleOf(frame()).maxHeight).toBe(759);
  });

  test("a sheet the app sizes takes no height of the frame's", async () => {
    const app = await renderFrame("sheet");

    expect(app.styleOf(frame()).maxHeight).toBeUndefined();
  });
});

/** How far the scroll area runs past the frame, and the room its content ends with. */
const endOf = (app: App) => {
  const scrollView = screen.getByTestId("native-scroll-view");
  const [area, content] = [scrollView.parentElement, scrollView.firstElementChild];
  if (area === null || content === null) {
    throw new Error("the frame drew no scroll area");
  }
  const past = app.styleOf(area).marginBottom;
  return { past: 0 - Number(past), room: app.styleOf(content).paddingBottom };
};

describe("the end of a fitted SheetFrame's scroll area", () => {
  // The two are equal, so a sheet that does not scroll stays as tall as its content.
  test("runs over the home indicator's inset, and the content ends clear of it", async () => {
    const app = await renderFrame("content");

    expect(endOf(app)).toEqual({ past: 34, room: 34 });
  });

  test("keeps the room beside an app's own padding", async () => {
    const app = await launchApp({ insets: DUO_INSETS });

    await app.renderInApp(
      <app.ui.SheetFrame fits="content" contentContainerClassName="pb-8">
        <span data-testid="content" />
      </app.ui.SheetFrame>,
    );

    expect(classesAround("content")).toContain("pb-8");
    expect(endOf(app).room).toBe(34);
    expect(screen.getByTestId("native-scroll-view").firstElementChild?.className).not.toContain(
      "pb-",
    );
  });

  test("ends on the keyboard while it is up", async () => {
    const app = await renderFrame("content");

    app.showKeyboard(336);
    expect(endOf(app)).toEqual({ past: 0, room: 0 });

    app.hideKeyboard();
    expect(endOf(app)).toEqual({ past: 34, room: 34 });
  });

  test("ends above a footer", async () => {
    const app = await launchApp({ insets: DUO_INSETS });

    await app.renderInApp(
      <app.ui.SheetFrame fits="content" footer={<span />}>
        <span />
      </app.ui.SheetFrame>,
    );

    expect(endOf(app)).toEqual({ past: 0, room: 0 });
  });
});

describe.each(["sheet", "content"] as const)(
  "the side insets of a SheetFrame that fits its %s",
  (fits) => {
    test("are none until iOS lays the sheet out", async () => {
      expect(sidesOf(await renderFrame(fits))).toEqual(NO_SIDES);
    });

    // Above the 34 pt home indicator, a sheet 588 pt high starts 230 pt down, where the column ends.
    test.each([
      { height: 588, expected: NO_SIDES },
      { height: 589, expected: DUO_SIDES },
    ])("clear the status bar's column at $height pt", async ({ height, expected }) => {
      const app = await renderFrame(fits);

      app.fireLayout(frame(), { width: DUO_WIDTH, height });

      expect(sidesOf(app)).toEqual(expected);
    });

    test("come while the keyboard lifts a short sheet to the column", async () => {
      const app = await renderFrame(fits);
      app.fireLayout(frame(), { width: DUO_WIDTH, height: 400 });

      app.showKeyboard(336);
      expect(sidesOf(app)).toEqual(DUO_SIDES);

      // The narrower content wrapped, and the sheet grew.
      app.fireLayout(frame(), { width: DUO_WIDTH, height: 440 });
      app.hideKeyboard();
      expect(sidesOf(app)).toEqual(NO_SIDES);
    });

    test("take the overlap on both sides of an iPhone on its side", async () => {
      const app = await renderFrame(fits, { top: 0, right: 59, bottom: 21, left: 59 });

      app.fireLayout(frame(), { width: DUO_WIDTH, height: 300 });

      expect(sidesOf(app)).toEqual({ paddingLeft: 51, paddingRight: 51 });
    });
  },
);

/** What iOS lays out for content whose height follows its width, until the frame settles. */
const settle = (app: App, heightAt: (contentWidth: number) => number): number => {
  let height = 0;
  for (let layouts = 1; layouts <= 10; layouts += 1) {
    const { paddingRight } = sidesOf(app);
    const next = heightAt(DUO_WIDTH - Number(paddingRight));
    if (next === height) {
      return layouts;
    }
    height = next;
    app.fireLayout(frame(), { width: DUO_WIDTH, height });
  }
  throw new Error("the sheet never settles");
};

/** The height of text that fills 400 pt of a sheet at its full width. */
const shortText = (width: number): number => 150_800 / width;

describe("a fitted SheetFrame beside the column", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  // 32 pt is the gutter: the picture loses a larger share of its width than the sheet does.
  test.each([1.65, 1.8, 2, 2.1])(
    "settles with a picture %d times as tall as it is wide",
    async (ratio) => {
      const app = await renderFrame("content");
      const heightAt = (width: number) => (width - 32) * ratio + 32;

      expect(settle(app, heightAt)).toBeLessThanOrEqual(5);
      expect(sidesOf(app)).toEqual(DUO_SIDES);
    },
  );

  test("settles with text, which grows as it narrows", async () => {
    const app = await renderFrame("content");

    expect(settle(app, (width) => 226_200 / width)).toBeLessThanOrEqual(3);
    expect(sidesOf(app)).toEqual(DUO_SIDES);
  });

  test("drops the insets a picture kept once the content changes", async () => {
    const app = await renderFrame("content");
    settle(app, (width) => (width - 32) * 1.8 + 32);

    settle(app, () => 300);

    expect(sidesOf(app)).toEqual(NO_SIDES);
  });

  test("drops the insets as rows of a fixed height leave, below the column", async () => {
    const app = await renderFrame("content");
    settle(app, () => 640);
    expect(sidesOf(app)).toEqual(DUO_SIDES);

    settle(app, () => 570);

    expect(sidesOf(app)).toEqual(NO_SIDES);
  });

  test("drops the insets each time a row of a fixed height leaves", async () => {
    const app = await renderFrame("content");
    for (const second of [0, 2, 4]) {
      vi.setSystemTime(second * 1000);
      settle(app, () => 640);
      expect(sidesOf(app)).toEqual(DUO_SIDES);

      vi.setSystemTime((second + 1) * 1000);
      settle(app, () => 570);
      expect(sidesOf(app)).toEqual(NO_SIDES);
    }
  });

  test("settles with a picture that takes its size a layout after its text", async () => {
    const app = await renderFrame("content");
    // Text of 100 pt, or 120 inset, over a picture of 500 pt, or 460 inset.
    let picture = 500;
    let height = 0;
    let layouts = 0;
    for (; layouts < 20; layouts += 1) {
      const isInset = sidesOf(app).paddingRight !== 0;
      const nextPicture = isInset ? 460 : 500;
      const next = (isInset ? 120 : 100) + picture;
      if (next === height && nextPicture === picture) {
        break;
      }
      picture = nextPicture;
      height = next;
      app.fireLayout(frame(), { width: DUO_WIDTH, height });
    }

    expect(layouts).toBeLessThan(12);
    expect(sidesOf(app)).toEqual(DUO_SIDES);
  });

  test("a sheet the keyboard lifts twice drops the insets each time it goes", async () => {
    const app = await renderFrame("content");
    settle(app, shortText);

    for (const _ of [1, 2, 3]) {
      app.showKeyboard(336);
      settle(app, shortText);
      expect(sidesOf(app)).toEqual(DUO_SIDES);
      app.hideKeyboard();
      settle(app, shortText);
      expect(sidesOf(app)).toEqual(NO_SIDES);
    }
  });

  test("a long sheet keeps the insets as the keyboard goes, before it is laid out taller", async () => {
    const app = await renderFrame("content");
    app.fireLayout(frame(), { width: DUO_WIDTH, height: 810 });
    app.showKeyboard(336);
    app.fireLayout(frame(), { width: DUO_WIDTH, height: 852 - 8 - 336 });

    app.hideKeyboard();

    expect(sidesOf(app)).toEqual(DUO_SIDES);
  });

  test("a sheet follows a fold to a window where it is clear, and back", async () => {
    const app = await renderFrame("content");
    app.fireLayout(frame(), { width: DUO_WIDTH, height: 800 });

    // Centred, 200 pt of sheet ends short of the inset, as on the open iPhone Duo.
    app.fireLayout(frame(), { width: 200, height: 800 });
    expect(sidesOf(app)).toEqual(NO_SIDES);

    app.fireLayout(frame(), { width: DUO_WIDTH, height: 800 });
    expect(sidesOf(app)).toEqual(DUO_SIDES);
  });

  test("a sheet laid out before the insets arrive takes its overlap once they do", async () => {
    const app = await launchApp();
    const sheet = (
      <app.ui.SheetFrame fits="content" testID="frame">
        <span />
      </app.ui.SheetFrame>
    );
    const { rerender } = await app.renderInApp(sheet);
    app.fireLayout(frame(), { width: DUO_WIDTH, height: 800 });

    app.setDeviceInsets(DUO_INSETS);
    // A new element of the same frame, so React renders it again rather than skip it.
    rerender(app.inProvider(cloneElement(sheet)));

    expect(sidesOf(app)).toEqual(DUO_SIDES);
  });
});
