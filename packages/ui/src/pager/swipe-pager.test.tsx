import { act, screen } from "@testing-library/react";
import { useState } from "react";
import type { ReactElement } from "react";
import type { View } from "react-native";
import { useAnimatedRef } from "react-native-reanimated";
import { describe, expect, test } from "vite-plus/test";

import { springConfig } from "#src/index.ts";
import { launchApp } from "#test/session.tsx";

type App = Awaited<ReturnType<typeof launchApp>>;

/** The pager's width on an iPhone 16. */
const WIDTH = 393;
/** A slider on page 1, edge to edge, 260 pt tall, 300 pt down the screen. */
const SLIDER = { x: 0, y: 300, width: WIDTH, height: 260 };

/** The words of the three pages and of the button under them. */
const COPY = { arc: "Page 1", bands: "Page 2", widgets: "Page 3", next: "Continue" } as const;

/** The track's style while `page` shows: shifted a pager's width per page. */
const at = (page: number) => ({ transform: [{ translateX: -page * WIDTH }] });

type Setup = {
  /** Whether the app's slider on page 1 claims its touches. */
  hasClaim?: boolean;
  /** Whether the slider has a box on screen yet. */
  isSliderPlaced?: boolean;
  onPageChange?: (page: number) => void;
};

/**
 * Three pages under a "Continue" button, as an onboarding renders them, laid out at `WIDTH`. Returns
 * every page the pager reported, and the track that slides.
 */
async function renderPager(
  app: App,
  { hasClaim = false, isSliderPlaced = true, onPageChange }: Setup = {},
) {
  const reported: number[] = [];

  function Onboarding(): ReactElement {
    const [page, setPage] = useState(0);
    const slider = useAnimatedRef<View>();
    return (
      <>
        <app.ui.SwipePager
          page={page}
          onPageChange={(next) => {
            reported.push(next);
            onPageChange?.(next);
            setPage(next);
          }}
          testID="onboarding.pager"
          claims={hasClaim ? [{ page: 0, area: slider }] : []}>
          <app.View key="arc">
            <app.View ref={slider} testID="slider" />
            {COPY.arc}
          </app.View>
          <app.View key="bands">{COPY.bands}</app.View>
          <app.View key="widgets">{COPY.widgets}</app.View>
        </app.ui.SwipePager>
        <button type="button" onClick={() => setPage(page + 1)}>
          {COPY.next}
        </button>
      </>
    );
  }

  await app.renderInApp(<Onboarding />);
  const frame = screen.getByTestId("onboarding.pager");
  app.fireLayout(frame, { width: WIDTH, height: 700 });
  if (isSliderPlaced) {
    app.placeInWindow(screen.getByTestId("slider"), SLIDER);
  }
  const track = (): Element => {
    const element = frame.firstElementChild;
    if (element === null) {
      throw new Error("the pager drew no track");
    }
    return element;
  };
  const trackStyle = () => app.styleOf(track());
  return { reported, track, trackStyle };
}

const springs = (app: App) => app.startedAnimations.filter(({ kind }) => kind === "spring");

describe("SwipePager", () => {
  test("lays its pages side by side, each as wide as the pager, and hides all but the shown one from VoiceOver", async () => {
    const app = await launchApp();
    const { track, trackStyle } = await renderPager(app);

    const pages = [...track().children];
    expect(pages.map((page) => page.textContent)).toEqual(["Page 1", "Page 2", "Page 3"]);
    expect(pages.map((page) => app.styleOf(page).width)).toEqual([WIDTH, WIDTH, WIDTH]);
    expect(app.styleOf(track()).width).toBe(WIDTH * 3);
    expect(pages.map((page) => page.getAttribute("aria-hidden"))).toEqual([
      "false",
      "true",
      "true",
    ]);
    expect(trackStyle()).toMatchObject(at(0));
  });

  test("lands a slow release on the nearest page, with the spring that does not bounce", async () => {
    const app = await launchApp();
    const { reported, trackStyle } = await renderPager(app);

    app.pan({ translationX: -150, velocityX: -100 });
    expect(reported).toEqual([0]);
    expect(trackStyle()).toMatchObject(at(0));

    app.pan({ translationX: -250, velocityX: -100 });
    expect(reported).toEqual([0, 1]);
    expect(trackStyle()).toMatchObject(at(1));
    expect(springs(app).at(-1)).toEqual({
      kind: "spring",
      target: -WIDTH,
      config: { ...springConfig(), velocity: -100 },
    });
  });

  test("turns one page the flick's way, however short, and bounces slightly", async () => {
    const app = await launchApp();
    const { reported, trackStyle } = await renderPager(app);

    app.pan({ translationX: -30, velocityX: -800 });

    expect(reported).toEqual([1]);
    expect(trackStyle()).toMatchObject(at(1));
    expect(springs(app).at(-1)?.config).toEqual({
      ...springConfig({ damping: 0.8 }),
      velocity: -800,
    });

    app.pan({ translationX: 30, velocityX: 800 });
    expect(reported).toEqual([1, 0]);
  });

  test("takes a release at 0.4 pt/ms as a flick, and one just slower as a slow release", async () => {
    const app = await launchApp();
    const { reported } = await renderPager(app);

    app.pan({ translationX: -30, velocityX: -399 });
    app.pan({ translationX: -30, velocityX: -400 });

    expect(reported).toEqual([0, 1]);
  });

  test("follows the finger a third of the way past either end, and keeps the first and the last page", async () => {
    const app = await launchApp();
    const { reported, trackStyle } = await renderPager(app);

    app.pan({ translationX: 60, isReleased: false });
    expect(trackStyle()).toMatchObject({ transform: [{ translateX: 20 }] });

    app.pan({ translationX: 80, velocityX: 900 });
    expect(reported).toEqual([0]);
    expect(trackStyle()).toMatchObject(at(0));

    app.pan({ translationX: -WIDTH * 2, velocityX: -100 });
    app.pan({ translationX: -90, isReleased: false });
    expect(trackStyle()).toMatchObject({ transform: [{ translateX: -WIDTH * 2 - 30 }] });

    app.pan({ translationX: -80, velocityX: -900 });
    expect(reported).toEqual([0, 2, 2]);
    expect(trackStyle()).toMatchObject(at(2));
  });

  test("springs to the page the app sets, without reporting it back", async () => {
    const app = await launchApp();
    const { reported, track, trackStyle } = await renderPager(app);

    act(() => {
      screen.getByRole("button", { name: "Continue" }).click();
    });

    expect(trackStyle()).toMatchObject(at(1));
    expect(springs(app)).toEqual([
      { kind: "spring", target: -WIDTH, config: { ...springConfig(), velocity: 0 } },
    ]);
    expect(reported).toEqual([]);
    expect([...track().children].map((page) => page.getAttribute("aria-hidden"))).toEqual([
      "true",
      "false",
      "true",
    ]);
  });

  test("reports a throwing onPageChange as ui.swipePager.pageChange, and still lands", async () => {
    const app = await launchApp();
    const failure = new Error("track failed");
    const { trackStyle } = await renderPager(app, {
      onPageChange: () => {
        throw failure;
      },
    });

    app.pan({ translationX: -250, velocityX: -100 });

    expect(app.errors.reported).toEqual([
      { cause: failure, operation: "ui.swipePager.pageChange" },
    ]);
    expect(trackStyle()).toMatchObject(at(1));
  });
});

describe("SwipePager under Reduce Motion", () => {
  test("stays put under the finger, and turns the page after a 40 pt swipe or a flick", async () => {
    const app = await launchApp({ isReduceMotionEnabled: true });
    const { reported, trackStyle } = await renderPager(app);

    app.pan({ translationX: -39, isReleased: false });
    expect(trackStyle()).toMatchObject(at(0));

    app.pan({ translationX: -39, velocityX: -100 });
    expect(reported).toEqual([]);

    app.pan({ translationX: -40, velocityX: -100 });
    expect(reported).toEqual([1]);
    expect(trackStyle()).toMatchObject(at(1));

    app.pan({ translationX: -10, velocityX: -500 });
    expect(reported).toEqual([1, 2]);
  });

  test("cross-fades over 200 ms whatever the setting, and never springs", async () => {
    const app = await launchApp({ isReduceMotionEnabled: true });
    const { track } = await renderPager(app);

    app.pan({ translationX: -30, velocityX: -800 });
    act(() => {
      screen.getByRole("button", { name: "Continue" }).click();
    });

    expect(springs(app)).toEqual([]);
    const fades = app.startedAnimations.filter(({ kind }) => kind === "timing");
    expect(fades).toHaveLength(2);
    for (const fade of fades) {
      expect(fade).toMatchObject({
        target: 1,
        config: { duration: 200, reduceMotion: "never" },
      });
    }
    expect(app.styleOf(track())).toMatchObject({
      opacity: 1,
      transform: [{ translateX: -WIDTH * 2 }],
    });
  });
});

describe("SwipePager claims", () => {
  test("leaves a touch that starts on a claimed view to the app", async () => {
    const app = await launchApp();
    const { reported, trackStyle } = await renderPager(app, { hasClaim: true });

    expect(app.pan({ at: { x: 200, y: 420 }, translationX: -250, velocityX: -800 })).toBe(false);
    expect(app.pan({ at: { x: 0, y: 300 }, translationX: -250 })).toBe(false);
    expect(app.pan({ at: { x: WIDTH, y: 560 }, translationX: -250 })).toBe(false);

    expect(reported).toEqual([]);
    expect(trackStyle()).toMatchObject(at(0));
  });

  test("turns the page on a touch that starts beside the claimed view", async () => {
    const app = await launchApp();
    const { reported } = await renderPager(app, { hasClaim: true });

    expect(app.pan({ at: { x: 200, y: 200 }, translationX: -250 })).toBe(true);
    expect(reported).toEqual([1]);
  });

  test("claims a touch only while the claimed view's page shows", async () => {
    const app = await launchApp();
    const { reported } = await renderPager(app, { hasClaim: true });

    app.pan({ at: { x: 200, y: 200 }, translationX: -250 });
    expect(app.pan({ at: { x: 200, y: 420 }, translationX: -250 })).toBe(true);

    expect(reported).toEqual([1, 2]);
  });

  test("takes the touch while the claimed view has no box on screen yet", async () => {
    const app = await launchApp();
    const { reported } = await renderPager(app, { hasClaim: true, isSliderPlaced: false });

    expect(app.pan({ at: { x: 200, y: 420 }, translationX: -250 })).toBe(true);
    expect(reported).toEqual([1]);
  });
});
