import { render } from "@testing-library/react";
import { describe, expect, test, vi } from "vite-plus/test";

import { alertLabels } from "#test/app-modules.tsx";
import { launchApp } from "#test/session.tsx";

describe("showNotice", () => {
  test("shows one button that dismisses, labelled with the label it is given", async () => {
    const { ui, shownAlerts } = await launchApp();

    ui.showNotice({ title: "Saved", message: "All done" }, alertLabels);

    expect(shownAlerts).toEqual([
      { title: "Saved", message: "All done", buttons: [{ text: "Done", onPress: undefined }] },
    ]);
  });

  test("labels the button with dismissText over the default, and calls onDismiss", async () => {
    const { ui, shownAlerts } = await launchApp();
    const onDismiss = vi.fn();

    ui.showNotice({ title: "Oops", dismissText: "Got it", onDismiss }, alertLabels);
    shownAlerts[0]?.buttons[0]?.onPress?.();

    expect(shownAlerts[0]?.buttons[0]?.text).toBe("Got it");
    expect(onDismiss).toHaveBeenCalledOnce();
  });
});

describe("showDestructiveConfirm", () => {
  test("shows a cancel button and a destructive confirm, with the labels it is given", async () => {
    const { ui, shownAlerts } = await launchApp();
    const onConfirm = vi.fn();

    ui.showDestructiveConfirm({ title: "Delete?", message: "No undo", onConfirm }, alertLabels);
    shownAlerts[0]?.buttons[1]?.onPress?.();

    expect(shownAlerts[0]).toMatchObject({
      title: "Delete?",
      message: "No undo",
      buttons: [
        { text: "Cancel", style: "cancel" },
        { text: "Confirm", style: "destructive" },
      ],
    });
    expect(onConfirm).toHaveBeenCalledOnce();
  });

  test("labels the buttons with dismissText and confirmText over the defaults", async () => {
    const { ui, shownAlerts } = await launchApp();
    const onDismiss = vi.fn();

    ui.showDestructiveConfirm(
      { title: "Delete?", dismissText: "Keep", confirmText: "Delete", onDismiss },
      alertLabels,
    );
    shownAlerts[0]?.buttons[0]?.onPress?.();

    expect(shownAlerts[0]?.buttons.map((button) => button.text)).toEqual(["Keep", "Delete"]);
    expect(onDismiss).toHaveBeenCalledOnce();
  });
});

describe("showConfirm", () => {
  test("shows a cancel button and a plain confirm that acts, with the labels it is given", async () => {
    const { ui, shownAlerts } = await launchApp();
    const onConfirm = vi.fn();

    ui.showConfirm({ title: "Not saved", message: "No network", onConfirm }, alertLabels);
    shownAlerts[0]?.buttons[1]?.onPress?.();

    expect(shownAlerts[0]).toMatchObject({
      title: "Not saved",
      message: "No network",
      buttons: [{ text: "Cancel", style: "cancel" }, { text: "Confirm" }],
    });
    expect(shownAlerts[0]?.buttons[1]?.style).toBeUndefined();
    expect(onConfirm).toHaveBeenCalledOnce();
  });

  test("labels the buttons with dismissText and confirmText over the defaults", async () => {
    const { ui, shownAlerts } = await launchApp();
    const onDismiss = vi.fn();

    ui.showConfirm(
      { title: "Not saved", dismissText: "Not now", confirmText: "Try Again", onDismiss },
      alertLabels,
    );
    shownAlerts[0]?.buttons[0]?.onPress?.();

    expect(shownAlerts[0]?.buttons.map((button) => button.text)).toEqual(["Not now", "Try Again"]);
    expect(onDismiss).toHaveBeenCalledOnce();
  });
});

describe("useAlerts", () => {
  test("shows alerts with the labels UiProvider holds", async () => {
    const { ui, renderInApp, shownAlerts } = await launchApp();
    const Probe = () => {
      const alerts = ui.useAlerts();
      alerts.showNotice({ title: "Hi" });
      alerts.showDestructiveConfirm({ title: "Sure?" });
      alerts.showConfirm({ title: "Again?" });
      return null;
    };

    await renderInApp(<Probe />);

    expect(shownAlerts.map((alert) => alert.buttons.map((button) => button.text))).toEqual([
      ["Done"],
      ["Cancel", "Confirm"],
      ["Cancel", "Confirm"],
    ]);
  });

  test("throws an error that names it and UiProvider when rendered outside the provider", async () => {
    const { ui } = await launchApp();
    const Probe = () => {
      ui.useAlerts();
      return null;
    };

    expect(() => render(<Probe />)).toThrow(/useAlerts is used outside UiProvider/);
  });
});
