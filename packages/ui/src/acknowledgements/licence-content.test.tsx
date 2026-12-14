import { screen } from "@testing-library/react";
import type { NativeScrollEvent, NativeSyntheticEvent } from "react-native";
import { describe, expect, test } from "vite-plus/test";

import type { LicenceContentProps } from "#src/index.ts";
import { labels, licences } from "#test/acknowledgements.ts";
import { launchApp } from "#test/session.tsx";

type App = Awaited<ReturnType<typeof launchApp>>;

async function renderLicence(app: App, props: Partial<LicenceContentProps> = {}) {
  await app.renderInApp(
    <app.ui.LicenceContent
      acknowledgements={app.ui.createAcknowledgements({
        load: () => Promise.resolve(licences),
        featured: [{ name: "react-native", label: "React Native" }],
      })}
      entry="2"
      labels={labels}
      standardNote={(name, licence) => `${name} names the ${licence} licence.`}
      {...props}
    />,
  );
}

/** The content container of the scroll view drawn as `testId`. */
const containerOf = (testId = "scroll-view"): Element => {
  const container = screen.getByTestId(testId).firstElementChild;
  if (container === null) {
    throw new Error("the scroll view draws no content container");
  }
  return container;
};

describe("LicenceContent", () => {
  test("draws the credit and the text alone: no sheet, no title and no band", async () => {
    const app = await launchApp();

    await renderLicence(app);

    expect(screen.getByText("© Meta Platforms, Inc. · MIT")).toBeTruthy();
    expect(screen.getByText("Version 0.83.2")).toBeTruthy();
    expect(screen.getByText("Permission is hereby granted, free of charge.")).toBeTruthy();
    expect(screen.queryByRole("heading")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByTestId("scroll-header-title")).toBeNull();
  });

  test("draws renderHeader's title over the credit, given the name a person knows the work by", async () => {
    const app = await launchApp();

    await renderLicence(app, { renderHeader: (name) => <h1>{name}</h1> });

    const head = containerOf().firstElementChild;
    expect(head?.firstElementChild?.textContent).toBe("React Native");
    expect(head?.firstElementChild?.tagName).toBe("H1");
    expect(head?.children[1]?.textContent).toBe("© Meta Platforms, Inc. · MIT");
  });

  test("keeps its own 14 pt gap under the frame's classes", async () => {
    const app = await launchApp();

    await renderLicence(app, { contentContainerClassName: "px-4 pt-2 pb-8" });

    expect(containerOf().className).toBe("gap-3.5 px-4 pt-2 pb-8");
  });

  test("hands the frame's scroll props to its scroll view", async () => {
    const app = await launchApp();
    const offsets: number[] = [];

    await renderLicence(app, {
      onScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => {
        offsets.push(event.nativeEvent.contentOffset.y);
      },
      scrollEventThrottle: 16,
      contentInsetAdjustmentBehavior: "automatic",
      contentContainerStyle: { paddingTop: 12 },
      testID: "licence",
    });
    app.scrollContent(screen.getByTestId("licence"), 30);

    expect(offsets).toEqual([30]);
    expect(screen.getByTestId("licence").dataset.scrollEventThrottle).toBe("16");
    expect(screen.getByTestId("licence").dataset.contentInsetAdjustment).toBe("automatic");
    expect(app.styleOf(containerOf("licence"))).toEqual({ paddingTop: 12 });
  });

  test("puts each of classNames on its part, over ui's own class", async () => {
    const app = await launchApp();

    await renderLicence(app, { classNames: { licenceCard: "rounded-[22px]" } });

    expect(containerOf().lastElementChild?.className).toContain("rounded-[22px]");
  });

  test("renders notFound in place of the content once the list holds no work at entry", async () => {
    const app = await launchApp();

    await renderLicence(app, { entry: "9", notFound: <span data-testid="not-found" /> });

    expect(screen.getByTestId("not-found")).toBeTruthy();
    expect(screen.queryByTestId("scroll-view")).toBeNull();
  });

  test("draws an empty scroll view for a work the list lacks without notFound", async () => {
    const app = await launchApp();

    await renderLicence(app, { entry: "9", renderHeader: (name) => <h1>{name}</h1> });

    expect(containerOf().children).toHaveLength(0);
  });
});
