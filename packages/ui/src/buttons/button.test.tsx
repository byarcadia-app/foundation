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

  test.each([
    { size: undefined, named: "plain", floor: "min-h-12" },
    { size: "sm", named: "small", floor: "min-h-10" },
    { size: "lg", named: "large", floor: "min-h-14" },
  ] as const)(
    "at the AX sizes a $named Button grows with its label from HeroUI's height",
    async ({ size, floor }) => {
      const app = await launchApp();
      app.setFontScale(1.5);

      await app.renderInApp(
        <app.ui.Button {...(size === undefined ? {} : { size })}>
          <app.ui.Button.Label>{label}</app.ui.Button.Label>
        </app.ui.Button>,
      );

      expect(app.renderedButtons.at(-1)?.className?.split(" ")).toEqual(["h-auto", floor, "py-2"]);
    },
  );

  // 1.118 is iOS's first size above the default, 1.353 the last below the AX ones.
  test.each([
    { fontScale: 1.118, size: undefined, named: "plain", floor: "min-h-12" },
    { fontScale: 1.353, size: undefined, named: "plain", floor: "min-h-12" },
    { fontScale: 1.353, size: "sm", named: "small", floor: "min-h-10" },
    { fontScale: 1.353, size: "lg", named: "large", floor: "min-h-14" },
  ] as const)(
    "at font scale $fontScale a $named Button grows from HeroUI's height, with no padding",
    async ({ fontScale, size, floor }) => {
      const app = await launchApp();
      app.setFontScale(fontScale);

      await app.renderInApp(
        <app.ui.Button {...(size === undefined ? {} : { size })}>
          <app.ui.Button.Label>{label}</app.ui.Button.Label>
        </app.ui.Button>,
      );

      expect(app.renderedButtons.at(-1)?.className?.split(" ")).toEqual(["h-auto", floor]);
    },
  );

  test.each([0.823, 1])("at font scale %s leaves HeroUI's height", async (fontScale) => {
    const app = await launchApp();
    app.setFontScale(fontScale);

    await app.renderInApp(<app.ui.Button>{label}</app.ui.Button>);

    expect(app.renderedButtons.at(-1)).not.toHaveProperty("className");
  });

  test.each(["h-9", "h-16", "size-9", "min-h-11", "h-auto min-h-9", "ios:h-9", "max-h-9", "!h-9"])(
    "below the AX sizes a Button with %s of the app's own stays as it is",
    async (className) => {
      const app = await launchApp();
      app.setFontScale(1.353);

      await app.renderInApp(<app.ui.Button className={className}>{label}</app.ui.Button>);

      expect(app.renderedButtons.at(-1)?.className).toBe(className);
    },
  );

  test("below the AX sizes keeps the app's other classes beside the growth", async () => {
    const app = await launchApp();
    app.setFontScale(1.353);

    await app.renderInApp(<app.ui.Button className="w-full">{label}</app.ui.Button>);

    expect(app.renderedButtons.at(-1)?.className).toBe("h-auto min-h-12 w-full");
  });

  test.each([
    { named: "a height", style: { height: 36 } },
    { named: "a least height", style: [{ opacity: 1 }, { minHeight: 36 }] },
  ])("below the AX sizes a Button whose style is $named stays as it is", async ({ style }) => {
    const app = await launchApp();
    app.setFontScale(1.353);

    await app.renderInApp(<app.ui.Button style={style}>{label}</app.ui.Button>);

    expect(app.renderedButtons.at(-1)).not.toHaveProperty("className");
  });

  test("below the AX sizes a style that sets no height leaves the Button to grow", async () => {
    const app = await launchApp();
    app.setFontScale(1.353);

    await app.renderInApp(<app.ui.Button style={{ borderRadius: 9999 }}>{label}</app.ui.Button>);

    expect(app.renderedButtons.at(-1)?.className).toBe("h-auto min-h-12");
  });

  test("at the AX sizes a taller height of the app's own wins", async () => {
    const app = await launchApp();
    app.setFontScale(1.5);

    await app.renderInApp(<app.ui.Button className="h-16">{label}</app.ui.Button>);

    expect(app.renderedButtons.at(-1)?.className?.split(" ")).not.toContain("h-auto");
    expect(app.renderedButtons.at(-1)?.className?.split(" ")).toContain("h-16");
  });

  test("at the AX sizes a shorter height of the app's own stops at HeroUI's", async () => {
    const app = await launchApp();
    app.setFontScale(1.5);

    await app.renderInApp(<app.ui.Button className="h-9">{label}</app.ui.Button>);

    expect(app.renderedButtons.at(-1)?.className?.split(" ")).toContain("min-h-12");
    expect(app.renderedButtons.at(-1)?.className?.split(" ")).toContain("h-9");
  });

  test.each([1.353, 1.5])(
    "at font scale %s an icon-only Button stays square",
    async (fontScale) => {
      const app = await launchApp();
      app.setFontScale(fontScale);

      await app.renderInApp(<app.ui.Button isIconOnly>{label}</app.ui.Button>);

      expect(app.renderedButtons.at(-1)).not.toHaveProperty("className");
    },
  );

  test("without the app's pressFeedback leaves HeroUI's own press", async () => {
    const app = await launchApp();

    await app.renderInApp(<app.ui.Button>{label}</app.ui.Button>);

    expect(app.renderedButtons.at(-1)).not.toHaveProperty("animation");
  });

  test("throws an error that names it and UiProvider when rendered outside the provider", async () => {
    const { ui } = await launchApp();

    expect(() => render(<ui.Button>{label}</ui.Button>)).toThrow(
      /Button is used outside UiProvider/,
    );
  });
});

/** A Board's press: 0.97 over 160 ms on the app's own curve. */
const easing = (progress: number): number => progress;
const pressFeedback = { scale: 0.97, duration: 160, easing };
const appScale = {
  value: 0.97,
  timingConfig: { duration: 160, easing },
  ignoreScaleCoefficient: true,
};
const highlight: { opacity: { value: [number, number] } } = { opacity: { value: [0, 0.2] } };

describe("Button's press", () => {
  test("presses at the app's pressFeedback, the same depth at every width", async () => {
    const app = await launchApp({ pressFeedback });

    await app.renderInApp(<app.ui.Button>{label}</app.ui.Button>);

    expect(app.renderedButtons.at(-1)?.animation).toEqual({ scale: appScale });
  });

  test("leaves HeroUI's easing where the app gives none", async () => {
    const app = await launchApp({ pressFeedback: { scale: 0.97, duration: 160 } });

    await app.renderInApp(<app.ui.Button>{label}</app.ui.Button>);

    expect(app.renderedButtons.at(-1)?.animation).toEqual({
      scale: { value: 0.97, timingConfig: { duration: 160 }, ignoreScaleCoefficient: true },
    });
  });

  test("merges a call site's scale over the app's, field by field, and keeps its highlight", async () => {
    const app = await launchApp({ pressFeedback });

    await app.renderInApp(
      <app.ui.Button animation={{ scale: { timingConfig: { duration: 80 } }, highlight }}>
        {label}
      </app.ui.Button>,
    );

    expect(app.renderedButtons.at(-1)?.animation).toEqual({
      scale: { ...appScale, timingConfig: { duration: 80, easing } },
      highlight,
    });
  });

  test("puts the app's scale beside a call site's highlight that sets no scale", async () => {
    const app = await launchApp({ pressFeedback });

    await app.renderInApp(<app.ui.Button animation={{ highlight }}>{label}</app.ui.Button>);

    expect(app.renderedButtons.at(-1)?.animation).toEqual({ scale: appScale, highlight });
  });

  test.each([false, "disabled", "disable-all"] as const)(
    "keeps animation={%s} from the call site off",
    async (animation) => {
      const app = await launchApp({ pressFeedback });

      await app.renderInApp(<app.ui.Button animation={animation}>{label}</app.ui.Button>);

      expect(app.renderedButtons.at(-1)?.animation).toBe(animation);
    },
  );

  test("keeps a call site's scale turned off", async () => {
    const app = await launchApp({ pressFeedback });

    await app.renderInApp(<app.ui.Button animation={{ scale: false }}>{label}</app.ui.Button>);

    expect(app.renderedButtons.at(-1)?.animation).toEqual({ scale: false });
  });

  test('adds no press to feedbackVariant="none"', async () => {
    const app = await launchApp({ pressFeedback });

    await app.renderInApp(<app.ui.Button feedbackVariant="none">{label}</app.ui.Button>);

    expect(app.renderedButtons.at(-1)).not.toHaveProperty("animation");
  });
});
