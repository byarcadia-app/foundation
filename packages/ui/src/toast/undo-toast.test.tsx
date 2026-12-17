import { fireEvent, screen } from "@testing-library/react";
import type { ToastComponentProps } from "heroui-native";
import { describe, expect, test, vi } from "vite-plus/test";

import { launchApp } from "#test/session.tsx";

type App = Awaited<ReturnType<typeof launchApp>>;

/** What HeroUI hands a toast's component: here only `hide` is read. */
const toastProps = (app: App, hide: () => void): ToastComponentProps => ({
  id: "toast-1",
  index: 0,
  total: app.makeMutable(1),
  heights: app.makeMutable<Record<string, number>>({}),
  show: () => "toast-2",
  hide,
});

describe("UndoToast", () => {
  test("stays six seconds", async () => {
    const { ui } = await launchApp();

    expect(ui.UNDO_MS).toBe(6000);
  });

  test("hides the toast, then calls onUndo, on a tap on its action", async () => {
    const app = await launchApp();
    const calls: string[] = [];

    await app.renderInApp(
      <app.ui.UndoToast
        {...toastProps(app, () => calls.push("hide"))}
        label="Removed Kate"
        actionLabel="Undo"
        onUndo={() => calls.push("undo")}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Undo" }));

    expect(screen.getByRole("alert").textContent).toBe("Removed KateUndo");
    expect(calls).toEqual(["hide", "undo"]);
  });

  test("reports a throwing onUndo as ui.undoToast.undo, once the toast hides", async () => {
    const app = await launchApp();
    const failure = new Error("restore failed");
    const hide = vi.fn();

    await app.renderInApp(
      <app.ui.UndoToast
        {...toastProps(app, hide)}
        label="Removed Kate"
        actionLabel="Undo"
        onUndo={() => {
          throw failure;
        }}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Undo" }));

    expect(hide).toHaveBeenCalledOnce();
    expect(app.errors.reported).toEqual([{ cause: failure, operation: "ui.undoToast.undo" }]);
  });

  test("sets the action beside the label, and under it at the accessibility sizes", async () => {
    const app = await launchApp();
    const element = (
      <app.ui.UndoToast
        {...toastProps(app, vi.fn())}
        label="Removed Kate"
        actionLabel="Undo"
        onUndo={vi.fn()}
      />
    );

    const { unmount } = await app.renderInApp(element);
    expect(screen.getByRole("alert").className).toBe("flex-row items-center gap-3");
    expect(screen.getByText("Removed Kate").className).toBe("flex-1");
    unmount();

    app.setFontScale(1.5);
    await app.renderInApp(element);
    expect(screen.getByRole("alert").className).toBe("gap-2");
    expect(screen.getByRole("button", { name: "Undo" }).className).toBe("h-auto min-h-11 self-end");
  });
});
