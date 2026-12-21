import { describe, expect, test } from "vite-plus/test";

import { launchApp } from "#test/session.tsx";

const findFade = (container: Element): Element => {
  const fade = container.querySelector("[class*='bg-linear']");
  if (fade === null) {
    throw new Error("no edge fade");
  }
  return fade;
};

describe("EdgeFade", () => {
  test("draws the background full at the bottom edge and clear inwards", async () => {
    const app = await launchApp();

    const { container } = await app.renderInApp(<app.ui.EdgeFade edge="bottom" height={32} />);
    const fade = findFade(container);

    expect(fade.className).toContain("bottom-0");
    expect(fade.className).toContain("from-background/0 to-background");
    expect(app.styleOf(fade).height).toBe(32);
  });

  test("draws the background full at the top edge and clear inwards", async () => {
    const app = await launchApp();

    const { container } = await app.renderInApp(
      <app.ui.EdgeFade edge="top" height={24} className="z-10" />,
    );
    const fade = findFade(container);

    expect(fade.className).toContain("top-0");
    expect(fade.className).toContain("from-background to-background/0");
    expect(fade.className).toContain("z-10");
  });
});
