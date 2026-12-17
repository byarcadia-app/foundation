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

  test("scrolls at accessibility text sizes, inside the safe area iOS adjusts for", async () => {
    const { ui } = await launchApp();

    render(<ui.CrashScreen title="Something went wrong" message="Your data is safe." />);

    expect(screen.getByTestId("native-scroll-view").dataset).toMatchObject({
      contentInsetAdjustment: "automatic",
      alwaysBounceVertical: "false",
    });
  });
});
