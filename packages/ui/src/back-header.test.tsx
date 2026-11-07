import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, expectTypeOf, test, vi } from "vite-plus/test";

import { launchApp } from "#test/session.tsx";

const step = "Step 2 of 3";

const press = (name: string) => {
  fireEvent.click(screen.getByRole("button", { name }));
};

describe("BackHeader", () => {
  test("goes back when the router can", async () => {
    const app = await launchApp();

    await app.renderInApp(<app.ui.BackHeader />);
    press("Go back");

    expect(app.router.navigations).toEqual([{ to: "back" }]);
  });

  test("replaces to the root when nothing is under a screen a deep link opened", async () => {
    const app = await launchApp();
    app.router.hasHistory = false;

    await app.renderInApp(<app.ui.BackHeader />);
    press("Go back");

    expect(app.router.navigations).toEqual([{ to: "replace", href: "/" }]);
  });

  test("replaces to fallbackHref when given one and the router cannot go back", async () => {
    const app = await launchApp();
    app.router.hasHistory = false;

    await app.renderInApp(<app.ui.BackHeader fallbackHref="/(tabs)/home" />);
    press("Go back");

    expect(app.router.navigations).toEqual([{ to: "replace", href: "/(tabs)/home" }]);
  });

  test("takes the label the screen gives in place of the provider's", async () => {
    const app = await launchApp();

    await app.renderInApp(<app.ui.BackHeader accessibilityLabel="Close" />);

    expect(screen.getByRole("button", { name: "Close" })).toBeDefined();
    expect(screen.queryByRole("button", { name: "Go back" })).toBeNull();
  });

  test("calls its own onPress in place of the router's", async () => {
    const app = await launchApp();
    const onPress = vi.fn();

    await app.renderInApp(<app.ui.BackHeader onPress={onPress} />);
    press("Go back");

    expect(onPress).toHaveBeenCalledOnce();
    expect(app.router.navigations).toEqual([]);
  });

  test("draws a plain chevron.left in the start corner, and the screen's slot opposite", async () => {
    const app = await launchApp();

    await app.renderInApp(
      <app.ui.BackHeader>
        <span>{step}</span>
      </app.ui.BackHeader>,
    );

    const row = screen.getByRole("button", { name: "Go back" }).parentElement;
    expect(app.symbols.rendered.at(-1)?.name).toBe("chevron.left");
    expect(app.renderedButtons.at(-1)?.variant).toBe("ghost");
    expect(row?.className).toContain("justify-between");
    expect(row?.lastElementChild?.textContent).toBe("Step 2 of 3");
  });

  test("takes another icon and variant, such as a glass xmark that closes", async () => {
    const app = await launchApp();

    await app.renderInApp(<app.ui.BackHeader icon="xmark" variant="default" />);

    expect(app.symbols.rendered.at(-1)?.name).toBe("xmark");
    expect(app.glassEffect.rendered).toHaveLength(1);
  });

  test('side="end" puts the button in the end corner with no slot', async () => {
    const app = await launchApp();

    await app.renderInApp(<app.ui.BackHeader side="end" icon="xmark" />);

    const row = screen.getByRole("button", { name: "Go back" }).parentElement;
    expect(row?.className).toContain("justify-end");
    expect(row?.children).toHaveLength(1);
  });

  test('side="end" takes no slot in its type', async () => {
    const { ui } = await launchApp();

    // @ts-expect-error The end corner has no slot opposite it.
    expectTypeOf(<ui.BackHeader side="end">{step}</ui.BackHeader>).toBeObject();
  });

  test("throws an error that names it and UiProvider when rendered outside the provider", async () => {
    const { ui } = await launchApp();

    expect(() => render(<ui.BackHeader />)).toThrow(/BackHeader is used outside UiProvider/);
  });
});
