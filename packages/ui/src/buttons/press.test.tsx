import { fireEvent, screen } from "@testing-library/react";
import type { ReactElement } from "react";
import { describe, expect, test, vi } from "vite-plus/test";

import { launchApp } from "#test/session.tsx";

type App = Awaited<ReturnType<typeof launchApp>>;

const NAME = "Save";
// `hidden` finds a `ScrollHeader` title before it arrives.
const button = () => screen.getByRole("button", { name: NAME, hidden: true });

/** Each pressable of the Package that HeroUI draws, with glass off so the fallbacks render. */
const PRESSABLES: [string, (app: App) => ReactElement][] = [
  ["Button", ({ ui }) => <ui.Button className="w-full">{NAME}</ui.Button>],
  ["IconButton", ({ ui }) => <ui.IconButton icon="plus" accessibilityLabel={NAME} />],
  ["a fab", ({ ui }) => <ui.IconButton icon="plus" size="fab" accessibilityLabel={NAME} />],
  ["CapsuleButton", ({ ui }) => <ui.CapsuleButton label={NAME} />],
  [
    "a ScrollHeader title",
    ({ ui }) => (
      <ui.ScreenLayout
        padding="standalone"
        headerMode="floating"
        header={<ui.ScrollHeader title={NAME} onTitlePress={() => {}} />}>
        {null}
      </ui.ScreenLayout>
    ),
  ],
];

describe.each(PRESSABLES)("the press of %s", (_name, element) => {
  test("dims while the finger is down under Reduce Motion", async () => {
    const app = await launchApp({ isReduceMotionEnabled: true, isApiAvailable: false });
    await app.renderInApp(element(app));
    const atRest = button().className;

    fireEvent.pointerDown(button());
    expect(button().classList).toContain("opacity-60");

    fireEvent.pointerUp(button());
    expect(button().className).toBe(atRest);
  });

  test("leaves the press to HeroUI without Reduce Motion", async () => {
    const app = await launchApp({ isApiAvailable: false });
    await app.renderInApp(element(app));

    fireEvent.pointerDown(button());

    expect(button().classList).not.toContain("opacity-60");
  });

  test("plays no haptic while the app turns press haptics off", async () => {
    const app = await launchApp({ hasPressHaptics: false, isApiAvailable: false });
    await app.renderInApp(element(app));

    fireEvent.click(button());

    expect(app.haptics.played).toEqual([]);
  });
});

describe("press haptics turned off", () => {
  test("silences the glass buttons too", async () => {
    const app = await launchApp({ hasPressHaptics: false });
    await app.renderInApp(<app.ui.IconButton icon="plus" accessibilityLabel={NAME} />);

    fireEvent.click(button());

    expect(app.haptics.played).toEqual([]);
  });
});

describe("Button under Reduce Motion", () => {
  test("calls the call site's onPressIn and onPressOut", async () => {
    const app = await launchApp({ isReduceMotionEnabled: true });
    const onPressIn = vi.fn();
    const onPressOut = vi.fn();
    await app.renderInApp(
      <app.ui.Button onPressIn={onPressIn} onPressOut={onPressOut}>
        {NAME}
      </app.ui.Button>,
    );

    fireEvent.pointerDown(button());
    fireEvent.pointerUp(button());

    expect(onPressIn).toHaveBeenCalledOnce();
    expect(onPressOut).toHaveBeenCalledOnce();
  });

  test.each([{ animation: false }, { feedbackVariant: "none" }] as const)(
    "does not dim where the call site turns the press off: %o",
    async (props) => {
      const app = await launchApp({ isReduceMotionEnabled: true });
      await app.renderInApp(<app.ui.Button {...props}>{NAME}</app.ui.Button>);

      fireEvent.pointerDown(button());

      expect(button().classList).not.toContain("opacity-60");
    },
  );
});
