import { screen } from "@testing-library/react";
import { describe, expect, test } from "vite-plus/test";

import { launchApp } from "#test/session.tsx";

const label = (page: number, total: number): string => `Page ${page + 1} of ${total}`;

/** Whether each dot is the shown one, by its colour. */
const active = () =>
  [...screen.getByTestId("dots").children].map((dot) =>
    dot.className.split(" ").includes("bg-foreground"),
  );

describe("PagerDots", () => {
  test("draws one dot per page and reads as one image with the app's label", async () => {
    const app = await launchApp();
    await app.renderInApp(<app.ui.PagerDots page={1} total={3} label={label} testID="dots" />);

    const dots = screen.getByTestId("dots");
    expect(dots.getAttribute("role")).toBe("img");
    expect(dots.getAttribute("aria-label")).toBe("Page 2 of 3");
    expect(dots.children).toHaveLength(3);
  });

  test("marks the shown page and follows it", async () => {
    const app = await launchApp();
    const { rerender } = await app.renderInApp(
      <app.ui.PagerDots page={0} total={3} label={label} testID="dots" />,
    );

    expect(active()).toEqual([true, false, false]);

    rerender(app.inProvider(<app.ui.PagerDots page={2} total={3} label={label} testID="dots" />));
    expect(active()).toEqual([false, false, true]);
  });

  test("puts classNames on every dot and on the shown one", async () => {
    const app = await launchApp();
    await app.renderInApp(
      <app.ui.PagerDots
        page={1}
        total={2}
        label={label}
        testID="dots"
        classNames={{ dot: "size-3", activeDot: "bg-primary" }}
      />,
    );

    const [first, second] = [...screen.getByTestId("dots").children];
    expect(first?.className).toContain("size-3");
    expect(first?.className).not.toContain("bg-primary");
    expect(second?.className).toContain("size-3");
    expect(second?.className).toContain("bg-primary");
  });
});
