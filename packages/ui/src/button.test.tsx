import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, test, vi } from "vite-plus/test";

import { launchApp } from "#test/session.tsx";

const label = "Save";

const press = (name: string) => {
  fireEvent.click(screen.getByRole("button", { name }));
};

describe("Button", () => {
  test("a press plays one light haptic and calls onPress", async () => {
    const app = await launchApp();
    const onPress = vi.fn();

    await app.renderInApp(
      <app.ui.Button onPress={onPress}>
        <app.ui.Button.Label>{label}</app.ui.Button.Label>
      </app.ui.Button>,
    );
    press("Save");

    expect(app.haptics.played).toEqual(["light"]);
    expect(onPress).toHaveBeenCalledOnce();
  });

  test("a disabled Button takes no press and plays no haptic", async () => {
    const app = await launchApp();
    const onPress = vi.fn();

    await app.renderInApp(
      <app.ui.Button isDisabled onPress={onPress}>
        <app.ui.Button.Label>{label}</app.ui.Button.Label>
      </app.ui.Button>,
    );
    press("Save");

    expect(app.haptics.played).toEqual([]);
    expect(onPress).not.toHaveBeenCalled();
  });

  test("passes its props to HeroUI's Button as they are", async () => {
    const app = await launchApp();

    await app.renderInApp(
      <app.ui.Button variant="secondary" className="w-full" testID="save">
        <app.ui.Button.Label>{label}</app.ui.Button.Label>
      </app.ui.Button>,
    );

    expect(app.renderedButtons.at(-1)).toEqual({
      variant: "secondary",
      className: "w-full",
      testID: "save",
    });
  });

  test("throws an error that names it and UiProvider when rendered outside the provider", async () => {
    const { ui } = await launchApp();

    expect(() => render(<ui.Button>{label}</ui.Button>)).toThrow(
      /Button is used outside UiProvider/,
    );
  });
});
