import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, test } from "vite-plus/test";

import { launchApp } from "#test/session.tsx";

const press = (name: string) => {
  fireEvent.click(screen.getByRole("button", { name }));
};

describe("IconButton", () => {
  test("throws an error that names it and UiProvider when rendered outside the provider", async () => {
    const { ui } = await launchApp();

    expect(() => render(<ui.IconButton icon="xmark" accessibilityLabel="Close" />)).toThrow(
      /IconButton is used outside UiProvider/,
    );
  });

  test.each(["light", "dark"] as const)(
    "with both glass gates true it renders the glass view in the %s scheme Uniwind paints",
    async (theme) => {
      const app = await launchApp({ theme });

      await app.renderInApp(<app.ui.IconButton icon="xmark" accessibilityLabel="Close" />);

      expect(app.glassEffect.rendered.at(-1)).toMatchObject({
        colorScheme: theme,
        glassEffectStyle: "regular",
        isInteractive: true,
      });
      expect(app.renderedButtons).toEqual([]);
    },
  );

  test("the glass view follows a theme Uniwind paints while it is mounted", async () => {
    const app = await launchApp({ theme: "light" });
    await app.renderInApp(<app.ui.IconButton icon="xmark" accessibilityLabel="Close" />);

    act(() => {
      app.paintTheme("dark");
    });

    expect(app.glassEffect.rendered.at(-1)?.colorScheme).toBe("dark");
  });

  test("the accent glass takes the theme's accent as its tint, and the default glass a hairline", async () => {
    const app = await launchApp();

    await app.renderInApp(
      <>
        <app.ui.IconButton icon="plus" variant="accent" accessibilityLabel="Add" />
        <app.ui.IconButton icon="xmark" accessibilityLabel="Close" />
      </>,
    );

    const [accent, plain] = app.glassEffect.rendered.slice(-2);
    expect(accent).toMatchObject({ tintColor: app.themeValue("accent") });
    expect(accent?.style).toMatchObject({ borderWidth: 0 });
    expect(plain).not.toHaveProperty("tintColor");
    expect(plain?.style).toMatchObject({ borderWidth: 1, borderColor: app.themeValue("border") });
  });

  test.each([
    ["icon", 44],
    ["fab", 56],
  ] as const)("the %s size draws a %i pt glass disc", async (size, diameter) => {
    const app = await launchApp();

    await app.renderInApp(<app.ui.IconButton icon="plus" size={size} accessibilityLabel="Add" />);

    expect(app.glassEffect.rendered.at(-1)?.style).toMatchObject({
      width: diameter,
      height: diameter,
      borderRadius: diameter / 2,
    });
  });

  test.each([
    ["the API gate is false", { isApiAvailable: false }],
    ["the component gate is false", { isComponentAvailable: false }],
    ["Reduce Transparency is on", { isReduceTransparencyEnabled: true }],
  ] as const)("renders HeroUI's tertiary Button when %s", async (_case, launch) => {
    const app = await launchApp(launch);

    await app.renderInApp(<app.ui.IconButton icon="xmark" accessibilityLabel="Close" />);

    expect(screen.queryByTestId("glass-view")).toBeNull();
    expect(app.renderedButtons.at(-1)).toMatchObject({ variant: "tertiary", isIconOnly: true });
  });

  test.each([
    ["default", "tertiary"],
    ["accent", "primary"],
    ["plain", "ghost"],
  ] as const)("the %s variant falls back to HeroUI's %s Button", async (variant, expected) => {
    const app = await launchApp({ isComponentAvailable: false });

    await app.renderInApp(
      <app.ui.IconButton icon="xmark" variant={variant} accessibilityLabel="Close" />,
    );

    expect(app.renderedButtons.at(-1)?.variant).toBe(expected);
  });

  test("the plain variant renders HeroUI's ghost Button even where glass renders", async () => {
    const app = await launchApp();

    await app.renderInApp(
      <app.ui.IconButton icon="chevron.left" variant="plain" accessibilityLabel="Back" />,
    );

    expect(screen.queryByTestId("glass-view")).toBeNull();
    expect(app.renderedButtons.at(-1)?.variant).toBe("ghost");
  });

  test("Reduce Transparency turned on while mounted moves the button to the fallback", async () => {
    const app = await launchApp();
    await app.renderInApp(<app.ui.IconButton icon="xmark" accessibilityLabel="Close" />);

    act(() => {
      app.setSystemSetting("reduceTransparencyChanged", true);
    });

    expect(app.renderedButtons.at(-1)?.variant).toBe("tertiary");
  });

  describe.each([
    ["on glass", {}],
    ["on the fallback", { isComponentAvailable: false }],
  ] as const)("a press %s", (_path, launch) => {
    test.each([
      ["icon", "light"],
      ["fab", "medium"],
    ] as const)("plays the %s size's %s haptic once and calls onPress", async (size, haptic) => {
      const app = await launchApp(launch);
      const presses: string[] = [];
      await app.renderInApp(
        <app.ui.IconButton
          icon="plus"
          size={size}
          accessibilityLabel="Add"
          onPress={() => presses.push("pressed")}
        />,
      );

      press("Add");

      expect(app.haptics.played).toEqual([haptic]);
      expect(presses).toEqual(["pressed"]);
    });

    test("plays no haptic and calls nothing while disabled", async () => {
      const app = await launchApp(launch);
      const presses: string[] = [];
      await app.renderInApp(
        <app.ui.IconButton
          icon="plus"
          isDisabled
          accessibilityLabel="Add"
          onPress={() => presses.push("pressed")}
        />,
      );

      press("Add");

      expect(app.haptics.played).toEqual([]);
      expect(presses).toEqual([]);
    });
  });

  test("the glass button is not interactive while disabled", async () => {
    const app = await launchApp();

    await app.renderInApp(<app.ui.IconButton icon="plus" isDisabled accessibilityLabel="Add" />);

    expect(app.glassEffect.rendered.at(-1)?.isInteractive).toBe(false);
  });

  test.each([
    ["default", "foreground"],
    ["accent", "accent-foreground"],
  ] as const)("the %s variant tints its symbol %s", async (variant, color) => {
    const app = await launchApp();

    await app.renderInApp(
      <app.ui.IconButton icon="plus" variant={variant} accessibilityLabel="Add" />,
    );

    expect(app.symbols.rendered.at(-1)).toMatchObject({
      name: "plus",
      tintColor: app.themeValue(color),
    });
  });
});

describe("GlassChromeDisc", () => {
  test("throws an error that names it and UiProvider when rendered outside the provider", async () => {
    const { ui } = await launchApp();

    expect(() => render(<ui.GlassChromeDisc />)).toThrow(
      /GlassChromeDisc is used outside UiProvider/,
    );
  });

  test("renders a glass disc behind its parent's content, in the scheme Uniwind paints", async () => {
    const app = await launchApp({ theme: "dark" });

    await app.renderInApp(<app.ui.GlassChromeDisc size="fab" />);

    expect(app.glassEffect.rendered.at(-1)).toMatchObject({
      colorScheme: "dark",
      glassEffectStyle: "regular",
      pointerEvents: "none",
      style: [
        { position: "absolute", top: 0, left: 0 },
        { borderRadius: 28, borderWidth: 1 },
      ],
    });
  });

  test.each([
    ["the API gate is false", { isApiAvailable: false }],
    ["the component gate is false", { isComponentAvailable: false }],
    ["Reduce Transparency is on", { isReduceTransparencyEnabled: true }],
  ] as const)("draws the surface behind a hairline when %s", async (_case, launch) => {
    const app = await launchApp(launch);

    await app.renderInApp(<app.ui.GlassChromeDisc />);

    expect(screen.queryByTestId("glass-view")).toBeNull();
    expect(document.querySelector(".bg-surface.border-border")).not.toBeNull();
  });
});

describe("CapsuleButton", () => {
  test("throws an error that names it and UiProvider when rendered outside the provider", async () => {
    const { ui } = await launchApp();

    expect(() => render(<ui.CapsuleButton label="Now" />)).toThrow(
      /CapsuleButton is used outside UiProvider/,
    );
  });

  test.each(["light", "dark"] as const)(
    "with both glass gates true it renders a 36 pt glass capsule in the %s scheme Uniwind paints",
    async (theme) => {
      const app = await launchApp({ theme });

      await app.renderInApp(<app.ui.CapsuleButton label="Now" />);

      expect(app.glassEffect.rendered.at(-1)).toMatchObject({
        colorScheme: theme,
        glassEffectStyle: "regular",
        isInteractive: true,
        style: { height: 36, borderRadius: 18 },
      });
      expect(app.renderedButtons).toEqual([]);
    },
  );

  test("the default glass carries a hairline and an accent label, the accent glass the accent's tint", async () => {
    const app = await launchApp();

    await app.renderInApp(
      <>
        <app.ui.CapsuleButton label="Now" />
        <app.ui.CapsuleButton label="Today" variant="accent" />
      </>,
    );

    const [untinted, accent] = app.glassEffect.rendered.slice(-2);
    expect(untinted).not.toHaveProperty("tintColor");
    expect(untinted?.style).toMatchObject({
      borderWidth: 1,
      borderColor: app.themeValue("border"),
    });
    expect(accent).toMatchObject({ tintColor: app.themeValue("accent") });
    expect(accent?.style).toMatchObject({ borderWidth: 0 });
    expect(screen.getByText("Now").className).toContain("text-accent");
    expect(screen.getByText("Today").className).toContain("text-accent-foreground");
  });

  test("the glass capsule widens its tap target to 44 pt from outside the glass view", async () => {
    const app = await launchApp();

    await app.renderInApp(<app.ui.CapsuleButton label="Now" />);

    // A touch area never reaches past its parent: inside the glass the slop would stop at 36 pt.
    const button = screen.getByRole("button", { name: "Now" });
    expect(button.dataset.hitSlop).toBe("4");
    expect(button.contains(screen.getByTestId("glass-view"))).toBe(true);
  });

  test.each([
    ["the API gate is false", { isApiAvailable: false }],
    ["the component gate is false", { isComponentAvailable: false }],
    ["Reduce Transparency is on", { isReduceTransparencyEnabled: true }],
  ] as const)(
    "renders HeroUI's tertiary Button behind a hairline when %s",
    async (_case, launch) => {
      const app = await launchApp(launch);

      await app.renderInApp(<app.ui.CapsuleButton label="Now" />);

      expect(screen.queryByTestId("glass-view")).toBeNull();
      const button = app.renderedButtons.at(-1);
      expect(button).toMatchObject({ variant: "tertiary", size: "sm", hitSlop: 4 });
      expect(button?.className).toContain("border border-border");
      expect(screen.getByText("Now").className).toContain("text-accent");
    },
  );

  test("the accent variant falls back to HeroUI's primary Button with no hairline", async () => {
    const app = await launchApp({ isComponentAvailable: false });

    await app.renderInApp(<app.ui.CapsuleButton label="Today" variant="accent" />);

    const button = app.renderedButtons.at(-1);
    expect(button?.variant).toBe("primary");
    expect(button?.className).not.toContain("border");
    expect(screen.getByText("Today").className).toContain("text-accent-foreground");
  });

  test("Reduce Transparency turned on while mounted moves the capsule to the fallback", async () => {
    const app = await launchApp();
    await app.renderInApp(<app.ui.CapsuleButton label="Now" />);

    act(() => {
      app.setSystemSetting("reduceTransparencyChanged", true);
    });

    expect(screen.queryByTestId("glass-view")).toBeNull();
    expect(app.renderedButtons.at(-1)?.variant).toBe("tertiary");
  });

  describe.each([
    ["on glass", {}],
    ["on the fallback", { isComponentAvailable: false }],
  ] as const)("a press %s", (_path, launch) => {
    test("plays the light haptic once and calls onPress", async () => {
      const app = await launchApp(launch);
      const presses: string[] = [];
      await app.renderInApp(
        <app.ui.CapsuleButton label="Now" onPress={() => presses.push("pressed")} />,
      );

      press("Now");

      expect(app.haptics.played).toEqual(["light"]);
      expect(presses).toEqual(["pressed"]);
    });

    test("plays no haptic and calls nothing while disabled", async () => {
      const app = await launchApp(launch);
      const presses: string[] = [];
      await app.renderInApp(
        <app.ui.CapsuleButton label="Now" isDisabled onPress={() => presses.push("pressed")} />,
      );

      press("Now");

      expect(app.haptics.played).toEqual([]);
      expect(presses).toEqual([]);
    });

    test("an accessibilityLabel replaces the label for VoiceOver", async () => {
      const app = await launchApp(launch);

      await app.renderInApp(
        <app.ui.CapsuleButton label="Now" accessibilityLabel="Back to the present" />,
      );

      expect(screen.getByRole("button", { name: "Back to the present" })).toBeDefined();
    });
  });

  test("the glass capsule is not interactive while disabled", async () => {
    const app = await launchApp();

    await app.renderInApp(<app.ui.CapsuleButton label="Now" isDisabled />);

    expect(app.glassEffect.rendered.at(-1)?.isInteractive).toBe(false);
  });
});

const pressFeedback = { scale: 0.97, duration: 160 };
const appPress = {
  scale: { value: 0.97, timingConfig: { duration: 160 }, ignoreScaleCoefficient: true },
};

describe("the app's pressFeedback", () => {
  test.each([
    ["IconButton's fallback", { isComponentAvailable: false }, "default"],
    ["IconButton's plain variant", {}, "plain"],
  ] as const)("presses %s at the app's value", async (_case, launch, variant) => {
    const app = await launchApp({ ...launch, pressFeedback });

    await app.renderInApp(
      <app.ui.IconButton icon="gearshape" variant={variant} accessibilityLabel="Settings" />,
    );

    expect(app.renderedButtons.at(-1)?.animation).toEqual(appPress);
  });

  test("presses CapsuleButton's fallback at the app's value", async () => {
    const app = await launchApp({ isComponentAvailable: false, pressFeedback });

    await app.renderInApp(<app.ui.CapsuleButton label="Now" />);

    expect(app.renderedButtons.at(-1)?.animation).toEqual(appPress);
  });

  test("leaves glass to its own native press, which renders no HeroUI Button", async () => {
    const app = await launchApp({ pressFeedback });

    await app.renderInApp(
      <>
        <app.ui.IconButton icon="xmark" accessibilityLabel="Close" />
        <app.ui.CapsuleButton label="Now" />
      </>,
    );

    expect(app.renderedButtons).toEqual([]);
    expect(app.glassEffect.rendered.length).toBeGreaterThan(0);
    for (const props of app.glassEffect.rendered) {
      expect(props.isInteractive).toBe(true);
    }
  });

  test("without it the fallback presses as HeroUI does", async () => {
    const app = await launchApp({ isComponentAvailable: false });

    await app.renderInApp(<app.ui.IconButton icon="xmark" accessibilityLabel="Close" />);

    expect(app.renderedButtons.at(-1)).not.toHaveProperty("animation");
  });
});

describe("testID", () => {
  test.each([
    ["on glass", {}],
    ["on the HeroUI fallback", { isComponentAvailable: false }],
  ] as const)(
    "reaches the native button of IconButton and CapsuleButton %s",
    async (_case, launch) => {
      const app = await launchApp(launch);

      await app.renderInApp(
        <>
          <app.ui.IconButton icon="xmark" accessibilityLabel="Close" testID="sheet.close" />
          <app.ui.CapsuleButton label="Now" testID="calendar.now" />
        </>,
      );

      expect(screen.getByRole("button", { name: "Close" }).dataset.testid).toBe("sheet.close");
      expect(screen.getByRole("button", { name: "Now" }).dataset.testid).toBe("calendar.now");
    },
  );
});
