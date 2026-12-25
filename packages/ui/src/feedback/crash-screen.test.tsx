import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, test, vi } from "vite-plus/test";

import { launchApp } from "#test/session.tsx";

describe("CrashScreen", () => {
  test("draws the title as a header and the message, with no provider above it", async () => {
    const { ui } = await launchApp();

    render(<ui.CrashScreen title="Something went wrong" message="Your data is safe." />);

    expect(screen.getByRole("heading").textContent).toBe("Something went wrong");
    expect(screen.getByText("Your data is safe.")).toBeDefined();
  });

  test("grows the title as iOS grows a title, so it breaks fewer words at the AX sizes", async () => {
    const { ui } = await launchApp();

    render(<ui.CrashScreen title="Something went wrong" message="Your data is safe." />);

    expect(screen.getByRole("heading").dataset.dynamicTypeRamp).toBe("title2");
  });

  test("draws a retry button that calls its onPress", async () => {
    const { ui } = await launchApp();
    const onPress = vi.fn();

    render(
      <ui.CrashScreen
        title="Something went wrong"
        message="Your data is safe."
        retry={{ label: "Try again", onPress }}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));

    expect(onPress).toHaveBeenCalledOnce();
  });

  test("draws no button without retry, as a failed migration's screen", async () => {
    const { ui } = await launchApp();

    render(<ui.CrashScreen title="The data cannot open" message="Update the app." />);

    expect(screen.queryByRole("button")).toBeNull();
  });

  test("scrolls at accessibility text sizes, inside the top and bottom insets iOS adjusts for", async () => {
    const { ui } = await launchApp();

    render(<ui.CrashScreen title="Something went wrong" message="Your data is safe." />);

    expect(screen.getByTestId("native-scroll-view").dataset).toMatchObject({
      contentInsetAdjustment: "automatic",
      alwaysBounceVertical: "false",
    });
  });

  test.each([
    { side: "a right", insets: { right: 84 }, padding: { paddingLeft: 0, paddingRight: 84 } },
    { side: "a left", insets: { left: 84 }, padding: { paddingLeft: 84, paddingRight: 0 } },
    { side: "no", insets: { bottom: 34 }, padding: { paddingLeft: 0, paddingRight: 0 } },
  ])("lays its content out in the room left by $side side inset", async ({ insets, padding }) => {
    const { ui, styleOf } = await launchApp({ insets });

    render(<ui.CrashScreen title="Something went wrong" message="Your data is safe." />);

    const room = screen.getByTestId("safe-area-view");
    expect(styleOf(room)).toEqual(padding);
    expect(room.contains(screen.getByRole("heading"))).toBe(true);
  });
});
