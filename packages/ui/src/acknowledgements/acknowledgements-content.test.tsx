import { fireEvent, screen } from "@testing-library/react";
import type { NativeScrollEvent, NativeSyntheticEvent } from "react-native";
import { describe, expect, test, vi } from "vite-plus/test";

import type {
  AcknowledgementsContentProps,
  FeaturedAcknowledgementsContentProps,
} from "#src/index.ts";
import { labels, licences } from "#test/acknowledgements.ts";
import { launchApp } from "#test/session.tsx";

type App = Awaited<ReturnType<typeof launchApp>>;

const FEATURED = [{ name: "suncalc" }, { name: "expo", label: "Expo" }];

/** The title an app of its own puts over a content. */
const APP_TITLE = "Licences";

const press = (name: string | RegExp) => {
  fireEvent.click(screen.getByRole("button", { name }));
};

const source = (app: App) =>
  app.ui.createAcknowledgements({ load: () => Promise.resolve(licences), featured: FEATURED });

/** The scroll offsets a plain `onScroll`, as a frame of the app's own writes it, was told. */
function scrollListener() {
  const offsets: number[] = [];
  const onScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    offsets.push(event.nativeEvent.contentOffset.y);
  };
  return { offsets, onScroll };
}

/** The content container of the scroll view drawn as `testId`. */
const containerOf = (testId: string): Element => {
  const container = screen.getByTestId(testId).firstElementChild;
  if (container === null) {
    throw new Error("the scroll view draws no content container");
  }
  return container;
};

async function renderList(app: App, props: Partial<AcknowledgementsContentProps> = {}) {
  await app.renderInApp(
    <app.ui.AcknowledgementsContent
      acknowledgements={source(app)}
      labels={labels}
      onOpenLicence={() => {}}
      {...props}
    />,
  );
}

async function renderFeatured(app: App, props: Partial<FeaturedAcknowledgementsContentProps> = {}) {
  await app.renderInApp(
    <app.ui.FeaturedAcknowledgementsContent
      acknowledgements={source(app)}
      labels={labels}
      allLabel={(count) => `All licences (${count})`}
      onOpenLicence={() => {}}
      onOpenAll={() => {}}
      {...props}
    />,
  );
}

describe("AcknowledgementsContent", () => {
  test("lists the works alone: no sheet, no title and no band", async () => {
    const app = await launchApp();
    const onOpenLicence = vi.fn();

    await renderList(app, { onOpenLicence });
    press(/^Expo/);

    expect(onOpenLicence).toHaveBeenCalledWith("0");
    expect(screen.getAllByRole("button")).toHaveLength(licences.works.length);
    expect(screen.queryByRole("heading")).toBeNull();
    expect(screen.queryByTestId("scroll-header-title")).toBeNull();
    expect(containerOf("flat-list").firstElementChild?.querySelector("[role=button]")).toBe(
      screen.getByRole("button", { name: /^Expo/ }),
    );
  });

  test("draws the app's header over the list and its note under it", async () => {
    const app = await launchApp();

    await renderList(app, { header: <h1>{APP_TITLE}</h1>, note: "Each row opens its licence." });

    const list = containerOf("flat-list");
    expect(list.firstElementChild?.textContent).toBe("Licences");
    expect(list.firstElementChild?.className).toBe("pb-3.5");
    expect(list.lastElementChild?.textContent).toBe("Each row opens its licence.");
  });

  test("hands the frame's scroll props to its list", async () => {
    const app = await launchApp();
    const { offsets, onScroll } = scrollListener();

    await renderList(app, {
      onScroll,
      scrollEventThrottle: 16,
      contentInsetAdjustmentBehavior: "automatic",
      contentContainerClassName: "px-4 pt-2 pb-8",
      contentContainerStyle: { paddingTop: 12 },
      showsVerticalScrollIndicator: false,
      testID: "acknowledgements.list",
    });
    app.scrollContent(screen.getByTestId("acknowledgements.list"), 90);

    const list = screen.getByTestId("acknowledgements.list");
    expect(offsets).toEqual([90]);
    expect(list.dataset.scrollEventThrottle).toBe("16");
    expect(list.dataset.contentInsetAdjustment).toBe("automatic");
    expect(list.dataset.showsVerticalScrollIndicator).toBe("false");
    expect(containerOf("acknowledgements.list").className).toBe("px-4 pt-2 pb-8");
    expect(app.styleOf(containerOf("acknowledgements.list"))).toEqual({ paddingTop: 12 });
  });

  test("puts each of classNames on its part, as the screen does", async () => {
    const app = await launchApp();

    await renderList(app, { classNames: { cardTop: "rounded-t-[22px]", rowName: "text-[19px]" } });

    expect(screen.getByRole("button", { name: /^Expo/ }).parentElement?.className).toContain(
      "rounded-t-[22px]",
    );
    expect(screen.getByText("suncalc").className).toContain("text-[19px]");
  });
});

describe("FeaturedAcknowledgementsContent", () => {
  test("draws the featured works and the row to every licence alone: no sheet and no title", async () => {
    const app = await launchApp();
    const onOpenLicence = vi.fn();
    const onOpenAll = vi.fn();

    await renderFeatured(app, { onOpenLicence, onOpenAll });
    press(/^Expo/);
    press("All licences (5)");

    expect(onOpenLicence).toHaveBeenCalledWith("0");
    expect(onOpenAll).toHaveBeenCalledOnce();
    expect(screen.getAllByRole("button")).toHaveLength(3);
    expect(screen.queryByRole("heading")).toBeNull();
    expect(screen.queryByTestId("scroll-header-title")).toBeNull();
  });

  test("draws the app's header over the cards, 22 pt apart under the frame's classes", async () => {
    const app = await launchApp();

    await renderFeatured(app, {
      header: <h1>{APP_TITLE}</h1>,
      contentContainerClassName: "px-4 pb-8",
    });

    const content = containerOf("scroll-view");
    expect(content.firstElementChild?.tagName).toBe("H1");
    expect(content.className).toBe("gap-[22px] px-4 pb-8");
  });

  test("hands the frame's scroll props to its scroll view", async () => {
    const app = await launchApp();
    const { offsets, onScroll } = scrollListener();

    await renderFeatured(app, {
      onScroll,
      scrollEventThrottle: 16,
      contentInsetAdjustmentBehavior: "automatic",
      testID: "acknowledgements",
    });
    app.scrollContent(screen.getByTestId("acknowledgements"), 40);

    expect(offsets).toEqual([40]);
    expect(screen.getByTestId("acknowledgements").dataset.scrollEventThrottle).toBe("16");
    expect(screen.getByTestId("acknowledgements").dataset.contentInsetAdjustment).toBe("automatic");
  });
});

/** The floating header's wrapper, whose measured height the content reserves. */
const bandWrapper = (): Element => {
  const wrapper = screen.getByRole("button", { name: "Close" }).closest(".absolute");
  if (wrapper === null) {
    throw new Error("the sheet's header is not drawn");
  }
  return wrapper;
};

describe("the screens built on the contents", () => {
  const screenProps = { closeLabel: "Close", onClose: () => {}, labels, onOpenLicence: () => {} };

  test("draws the full list's content with the sheet's gutter under the band, which reads its scroll", async () => {
    const app = await launchApp();

    await app.renderInApp(
      <app.ui.AcknowledgementsScreen
        {...screenProps}
        acknowledgements={source(app)}
        title="All licences"
      />,
    );
    app.fireLayout(bandWrapper(), { height: 72 });
    app.scrollContent(screen.getByTestId("flat-list"), 200);

    expect(containerOf("flat-list").className).toBe("px-4 pt-2 pb-safe-offset-8");
    expect(app.styleOf(containerOf("flat-list"))).toEqual({ paddingTop: 72 });
    expect(screen.getByTestId("scroll-header-title").getAttribute("aria-hidden")).toBe("false");
  });

  test("draws the short list's content with the sheet's gutter under the band, which reads its scroll", async () => {
    const app = await launchApp();

    await app.renderInApp(
      <app.ui.FeaturedAcknowledgementsScreen
        {...screenProps}
        acknowledgements={source(app)}
        title="Acknowledgements"
        allLabel={(count) => `All licences (${count})`}
        onOpenAll={() => {}}
      />,
    );
    app.fireLayout(bandWrapper(), { height: 72 });
    app.scrollContent(screen.getByTestId("scroll-view"), 200);

    const content = containerOf("scroll-view");
    expect(content.className).toBe("gap-[22px] px-4 pt-2 pb-safe-offset-8");
    expect(content.firstElementChild?.textContent).toBe("Acknowledgements");
    expect(app.styleOf(content)).toEqual({ paddingTop: 72 });
    expect(screen.getByTestId("scroll-view").dataset.showsVerticalScrollIndicator).toBe("false");
    expect(screen.getByTestId("scroll-header-title").getAttribute("aria-hidden")).toBe("false");
  });
});
