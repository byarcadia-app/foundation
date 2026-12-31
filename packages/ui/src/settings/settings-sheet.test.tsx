import { fireEvent, render, screen, within } from "@testing-library/react";
import { createRef } from "react";
import type { ReactNode } from "react";
import type { ViewInstance } from "react-native";
import { describe, expect, expectTypeOf, test, vi } from "vite-plus/test";

import { launchApp } from "#test/session.tsx";

const EDIT = "Edit";

type App = Awaited<ReturnType<typeof launchApp>>;

const scrollView = (): Element => screen.getByTestId("scroll-view");
const bandTitle = (): Element => screen.getByTestId("scroll-header-title");
/** The large title in the content, hidden from VoiceOver or not; the band's title is a heading too. */
const largeTitle = (): HTMLElement =>
  within(screen.getByTestId("scroll-view")).getByRole("heading", { hidden: true });
const press = (name: string) => {
  fireEvent.click(screen.getByRole("button", { name }));
};

/** The band's row, which holds the start slot and the ×. */
const bandRow = (): Element => {
  const row = screen.getByRole("button", { name: "Close" }).closest(".min-h-18");
  if (row === null) {
    throw new Error("the band's row is not drawn");
  }
  return row;
};

/**
 * Lays the sheet out as iOS does: the band's row 72 pt high, the large title 39 pt high at
 * `titleTop`, so the band's title starts to arrive at `titleTop + 39 - 72`.
 */
function layOut(app: App, titleTop: number): void {
  app.fireLayout(bandRow(), { height: 72 });
  app.fireLayout(largeTitle(), { y: titleTop, height: 39 });
}

describe("SettingsSheet", () => {
  test("draws the × with the app's label, which calls onClose", async () => {
    const app = await launchApp();
    const onClose = vi.fn();

    await app.renderInApp(
      <app.ui.SettingsSheet closeLabel="Close" onClose={onClose}>
        <span />
      </app.ui.SettingsSheet>,
    );
    press("Close");

    expect(onClose).toHaveBeenCalledOnce();
    expect(app.router.navigations).toEqual([]);
  });

  test("draws the back chevron with backLabel, which goes back through the router", async () => {
    const app = await launchApp();

    await app.renderInApp(
      <app.ui.SettingsSheet closeLabel="Close" onClose={() => {}} backLabel="Back, Settings">
        <span />
      </app.ui.SettingsSheet>,
    );
    press("Back, Settings");

    expect(app.router.navigations).toEqual([{ to: "back" }]);
    expect(app.symbols.rendered.some((symbol) => symbol.name === "chevron.left")).toBe(true);
  });

  test("draws no back chevron without backLabel", async () => {
    const app = await launchApp();

    await app.renderInApp(
      <app.ui.SettingsSheet closeLabel="Close" onClose={() => {}}>
        <span />
      </app.ui.SettingsSheet>,
    );

    expect(
      screen.getAllByRole("button").map((button) => button.getAttribute("aria-label")),
    ).toEqual(["Close"]);
  });

  test("draws end in place of the × on a pushed screen, and keeps the back chevron", async () => {
    const app = await launchApp();
    const onAdd = vi.fn();

    await app.renderInApp(
      <app.ui.SettingsSheet
        title="Places"
        backLabel="Back, Settings"
        end={<app.ui.IconButton icon="plus" accessibilityLabel="Add a place" onPress={onAdd} />}>
        <span />
      </app.ui.SettingsSheet>,
    );
    press("Add a place");

    expect(onAdd).toHaveBeenCalledOnce();
    expect(
      screen.getAllByRole("button").map((button) => button.getAttribute("aria-label")),
    ).toEqual(["Back, Settings", "Add a place"]);
  });

  test("takes end only with backLabel, and in place of the ×", async () => {
    const { ui } = await launchApp();

    expectTypeOf(
      // @ts-expect-error A sheet with no × and no back chevron has no way out in its band.
      <ui.SettingsSheet end={<span />}>
        <span />
      </ui.SettingsSheet>,
    ).toBeObject();
    expectTypeOf(
      // @ts-expect-error The × is not drawn, so nothing labels or closes it.
      <ui.SettingsSheet end={<span />} backLabel="Back" closeLabel="Close" onClose={() => {}}>
        <span />
      </ui.SettingsSheet>,
    ).toBeObject();
  });

  test("draws its title large over the content, and in the band once it scrolls under it", async () => {
    const app = await launchApp();

    await app.renderInApp(
      <app.ui.SettingsSheet title="Settings" closeLabel="Close" onClose={() => {}}>
        <span />
      </app.ui.SettingsSheet>,
    );
    layOut(app, 80);

    expect(largeTitle().textContent).toBe("Settings");
    expect(largeTitle().dataset.maxFontSizeMultiplier).toBe(String(40 / 34));
    expect(bandTitle().textContent).toBe("Settings");

    app.scrollContent(scrollView(), 47 + 27);

    expect(largeTitle().getAttribute("aria-hidden")).toBe("false");

    app.scrollContent(scrollView(), 47 + 28);

    expect(largeTitle().getAttribute("aria-hidden")).toBe("true");
    expect(bandTitle().getAttribute("aria-hidden")).toBe("false");
  });

  test("merges classNames.title over the large title it draws", async () => {
    const app = await launchApp();

    await app.renderInApp(
      <app.ui.SettingsSheet
        title="Settings"
        classNames={{ title: "px-0 font-serif font-semibold" }}
        closeLabel="Close"
        onClose={() => {}}>
        <span />
      </app.ui.SettingsSheet>,
    );

    expect(largeTitle().className).toBe(
      "text-[34px] leading-[39px] tracking-[-0.68px] text-foreground px-0 font-serif font-semibold",
    );
  });

  test("draws its large title in ui's own classes without classNames", async () => {
    const app = await launchApp();

    await app.renderInApp(
      <app.ui.SettingsSheet title="Settings" closeLabel="Close" onClose={() => {}}>
        <span />
      </app.ui.SettingsSheet>,
    );

    expect(largeTitle().className).toBe(
      "px-2 text-[34px] leading-[39px] font-bold tracking-[-0.68px] text-foreground",
    );
  });

  test("puts bandTitle in the band alone, for a screen that draws its own large title", async () => {
    const app = await launchApp();

    await app.renderInApp(
      <app.ui.SettingsSheet bandTitle="About" closeLabel="Close" onClose={() => {}}>
        <app.ui.SettingsTitle title="Daylight" />
      </app.ui.SettingsSheet>,
    );

    expect(bandTitle().textContent).toBe("About");
    expect(largeTitle().textContent).toBe("Daylight");
  });

  test("spaces the content by gap, inside the sheet's gutter", async () => {
    const app = await launchApp();

    await app.renderInApp(
      <app.ui.SettingsSheet gap="18" closeLabel="Close" onClose={() => {}}>
        <span />
      </app.ui.SettingsSheet>,
    );

    expect(scrollView().firstElementChild?.className).toContain("px-4 pt-2 gap-[18px]");
  });

  test('takes a content that is itself the scroll view with scrolls: "child"', async () => {
    const app = await launchApp();

    function Licences(): ReactNode {
      // It throws anywhere but in the child of a `scrolls="child"` layout.
      app.ui.useScreenScroll();
      return <span data-testid="licences" />;
    }

    await app.renderInApp(
      <app.ui.SettingsSheet
        scrolls="child"
        bandTitle="Licences"
        closeLabel="Close"
        onClose={() => {}}>
        <Licences />
      </app.ui.SettingsSheet>,
    );

    expect(screen.getByTestId("licences")).toBeDefined();
    expect(screen.queryByRole("heading")).toBeNull();
    expect(app.ui.settingsContentClasses).toBe("px-4 pt-2 pb-safe-offset-8");
  });

  test('takes no title or gap with scrolls: "child", where the content draws its own', async () => {
    const { ui } = await launchApp();

    expectTypeOf(
      // @ts-expect-error The child draws its own large title.
      <ui.SettingsSheet scrolls="child" title="Licences" closeLabel="Close" onClose={() => {}}>
        <span />
      </ui.SettingsSheet>,
    ).toBeObject();
    expectTypeOf(
      // @ts-expect-error A title is drawn by the sheet or by the screen, never both.
      <ui.SettingsSheet title="About" bandTitle="About" closeLabel="Close" onClose={() => {}}>
        <span />
      </ui.SettingsSheet>,
    ).toBeObject();
  });

  test("throws an error that names it and UiProvider when rendered outside the provider", async () => {
    const { ui } = await launchApp();

    expect(() =>
      render(
        <ui.SettingsSheet closeLabel="Close" onClose={() => {}}>
          <span />
        </ui.SettingsSheet>,
      ),
    ).toThrow(/SettingsSheet is used outside UiProvider/);
  });

  test("keeps its keyboardBlock whole above the keyboard, not only the caret", async () => {
    const app = await launchApp({ insets: { top: 59, bottom: 34 } });
    const block = createRef<ViewInstance>();

    await app.renderInApp(
      <app.ui.SettingsSheet closeLabel="Close" onClose={vi.fn()} keyboardBlock={block}>
        <app.View ref={block} testID="block" />
      </app.ui.SettingsSheet>,
    );
    app.placeInWindow(scrollView(), { y: 0, height: app.windowSize.height });
    app.placeInWindow(screen.getByTestId("block"), { y: 600, height: 120 });
    app.focusInput(620);
    app.showKeyboard(336);
    await app.settleMeasures();

    // The band ends at 852 - 336 - 8 = 508; the block ends at 720.
    expect(app.scrolledTo).toEqual([{ y: 212, animated: true }]);
  });
});

describe("SheetBand and useSheetTitle", () => {
  test("tie a screen's own large title to the band, offset by the wrapper it sits in", async () => {
    const app = await launchApp();

    function Places(): ReactNode {
      const { band, largeTitle: props, onParentLayout } = app.ui.useSheetTitle();
      return (
        <app.ui.ScreenLayout
          padding="sheet"
          headerMode="floating"
          header={
            <app.ui.SheetBand {...band} title="Places" closeLabel="Close" onClose={() => {}} />
          }>
          <app.View testID="wrapper" onLayout={onParentLayout}>
            <app.View
              testID="places-title"
              {...(props.onLayout === undefined ? {} : { onLayout: props.onLayout })}
              accessibilityElementsHidden={props.accessibilityElementsHidden ?? false}
            />
          </app.View>
        </app.ui.ScreenLayout>
      );
    }

    await app.renderInApp(<Places />);
    const title = screen.getByTestId("places-title");
    app.fireLayout(screen.getByTestId("wrapper"), { y: 60 });
    app.fireLayout(bandRow(), { height: 72 });
    app.fireLayout(title, { y: 20, height: 39 });

    app.scrollContent(scrollView(), 60 + 20 + 39 - 72 + 27);
    expect(title.getAttribute("aria-hidden")).toBe("false");

    app.scrollContent(scrollView(), 60 + 20 + 39 - 72 + 28);
    expect(title.getAttribute("aria-hidden")).toBe("true");
  });

  test("draws no × on a sheet that cannot close, and keeps the start slot", async () => {
    const app = await launchApp();

    await app.renderInApp(
      <app.ui.ScreenLayout
        padding="sheet"
        headerMode="floating"
        header={<app.ui.SheetBand start={<span>{EDIT}</span>} canClose={false} />}>
        <span />
      </app.ui.ScreenLayout>,
    );

    expect(screen.queryByRole("button", { name: "Close" })).toBeNull();
    expect(screen.getByText(EDIT)).toBeDefined();
  });

  test("draws end where the × stands, on a band that draws no ×", async () => {
    const app = await launchApp();

    await app.renderInApp(
      <app.ui.ScreenLayout
        padding="sheet"
        headerMode="floating"
        header={
          <app.ui.SheetBand
            start={<span data-testid="start" />}
            canClose={false}
            end={<span data-testid="end" />}
          />
        }>
        <span />
      </app.ui.ScreenLayout>,
    );

    const row = screen.getByTestId("end").closest(".min-h-18");
    expect(row?.firstElementChild?.contains(screen.getByTestId("start"))).toBe(true);
    expect(row?.lastElementChild?.contains(screen.getByTestId("end"))).toBe(true);
    expect(screen.queryByRole("button")).toBeNull();
  });

  test("takes no close label or action on a sheet that cannot close", async () => {
    const { ui } = await launchApp();

    expectTypeOf(
      // @ts-expect-error end stands in place of the ×, never beside it.
      <ui.SheetBand closeLabel="Close" onClose={() => {}} end={<span />} />,
    ).toBeObject();

    expectTypeOf(
      // @ts-expect-error No × is drawn, so nothing labels or closes it.
      <ui.SheetBand canClose={false} closeLabel="Close" onClose={() => {}} />,
    ).toBeObject();
  });

  test("useLargeTitle hands no props outside a SettingsSheet", async () => {
    const { ui } = await launchApp();
    let read: ReturnType<typeof ui.useLargeTitle> | undefined;

    function Title(): ReactNode {
      read = ui.useLargeTitle();
      return null;
    }

    render(<Title />);

    expect(read).toEqual({ largeTitle: {} });
  });
});
