import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, test, vi } from "vite-plus/test";

import { launchApp } from "#test/session.tsx";

/** The app's words: the component holds none. */
const TITLE = "No remarks yet";
const DESCRIPTION = "Add your first one.";
const ACTION = "Add a remark";

describe("ScreenState", () => {
  test("draws the app's drawing, words and actions, with no text of its own and no provider", async () => {
    const { ui, View } = await launchApp();
    const onPress = vi.fn();

    const { container } = render(
      <ui.ScreenState>
        <ui.ScreenState.Drawing>
          <View testID="drawing" />
        </ui.ScreenState.Drawing>
        <ui.ScreenState.Title>{TITLE}</ui.ScreenState.Title>
        <ui.ScreenState.Description>{DESCRIPTION}</ui.ScreenState.Description>
        <ui.ScreenState.Actions>
          <button type="button" onClick={onPress}>
            {ACTION}
          </button>
        </ui.ScreenState.Actions>
      </ui.ScreenState>,
    );
    fireEvent.click(screen.getByRole("button", { name: ACTION }));

    expect(screen.getByTestId("drawing")).toBeDefined();
    expect(container.textContent).toBe(TITLE + DESCRIPTION + ACTION);
    expect(onPress).toHaveBeenCalledOnce();
  });

  test("reads the title as a heading and skips the drawing", async () => {
    const { ui, View } = await launchApp();

    render(
      <ui.ScreenState>
        <ui.ScreenState.Drawing>
          <View testID="drawing" />
        </ui.ScreenState.Drawing>
        <ui.ScreenState.Title>{TITLE}</ui.ScreenState.Title>
        <ui.ScreenState.Description>{DESCRIPTION}</ui.ScreenState.Description>
      </ui.ScreenState>,
    );

    expect(screen.getByRole("heading").textContent).toBe(TITLE);
    expect(screen.getByTestId("drawing").closest("[aria-hidden='true']")).not.toBeNull();
    expect(screen.getByRole("heading").closest("[aria-hidden='true']")).toBeNull();
  });

  test("grows the title as iOS grows a title, so it breaks fewer words at the AX sizes", async () => {
    const { ui } = await launchApp();

    render(
      <ui.ScreenState>
        <ui.ScreenState.Title>{TITLE}</ui.ScreenState.Title>
      </ui.ScreenState>,
    );

    expect(screen.getByRole("heading").dataset.dynamicTypeRamp).toBe("title2");
  });

  test("scrolls its actions with its content, so they stay reachable at the accessibility text sizes", async () => {
    const { ui } = await launchApp();

    render(
      <ui.ScreenState>
        <ui.ScreenState.Title>{TITLE}</ui.ScreenState.Title>
        <ui.ScreenState.Actions>
          <button type="button">{ACTION}</button>
        </ui.ScreenState.Actions>
      </ui.ScreenState>,
    );

    const scroll = screen.getByTestId("native-scroll-view");
    expect(scroll.contains(screen.getByRole("button"))).toBe(true);
    expect(scroll.dataset).toMatchObject({
      contentInsetAdjustment: "automatic",
      alwaysBounceVertical: "false",
    });
  });

  test("takes a tap on an action while the keyboard is up, as under a search with no results", async () => {
    const { ui } = await launchApp();

    render(
      <ui.ScreenState>
        <ui.ScreenState.Title>{TITLE}</ui.ScreenState.Title>
      </ui.ScreenState>,
    );

    expect(screen.getByTestId("native-scroll-view").dataset).toMatchObject({
      keyboardShouldPersistTaps: "handled",
    });
  });

  test("colours the words from the theme's tokens", async () => {
    const { ui } = await launchApp();

    render(
      <ui.ScreenState>
        <ui.ScreenState.Title>{TITLE}</ui.ScreenState.Title>
        <ui.ScreenState.Description>{DESCRIPTION}</ui.ScreenState.Description>
      </ui.ScreenState>,
    );

    expect(screen.getByRole("heading").classList).toContain("text-foreground");
    expect(screen.getByText(DESCRIPTION).classList).toContain("text-muted");
  });

  test("merges each part's className over its own", async () => {
    const { ui, View } = await launchApp();

    render(
      <ui.ScreenState className="bg-surface" contentContainerClassName="justify-start">
        <ui.ScreenState.Drawing className="items-start">
          <View testID="drawing" />
        </ui.ScreenState.Drawing>
        <ui.ScreenState.Title className="text-[22px] leading-7">{TITLE}</ui.ScreenState.Title>
        <ui.ScreenState.Description className="text-foreground">
          {DESCRIPTION}
        </ui.ScreenState.Description>
        <ui.ScreenState.Actions className="self-stretch items-stretch">
          <button type="button">{ACTION}</button>
        </ui.ScreenState.Actions>
      </ui.ScreenState>,
    );

    const scroll = screen.getByTestId("native-scroll-view");
    expect(scroll.classList).toContain("bg-surface");
    const content = scroll.firstElementChild?.firstElementChild;
    expect(content?.classList).toContain("justify-start");
    expect(content?.classList).not.toContain("justify-center");

    const drawing = screen.getByTestId("drawing").parentElement;
    expect(drawing?.classList).toContain("items-start");
    expect(drawing?.classList).not.toContain("items-center");

    const title = screen.getByRole("heading");
    expect(title.classList).toContain("text-[22px]");
    expect(title.classList).not.toContain("text-2xl");

    const description = screen.getByText(DESCRIPTION);
    expect(description.classList).toContain("text-foreground");
    expect(description.classList).not.toContain("text-muted");

    const actions = screen.getByRole("button").parentElement;
    expect(actions?.classList).toContain("items-stretch");
    expect(actions?.classList).not.toContain("items-center");
  });
});
