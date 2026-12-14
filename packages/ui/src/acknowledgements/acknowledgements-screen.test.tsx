import { fireEvent, getDefaultNormalizer, screen, within } from "@testing-library/react";
import { describe, expect, test, vi } from "vite-plus/test";

import type { FeaturedWork } from "#src/index.ts";
import { labels, licences, work } from "#test/acknowledgements.ts";
import { launchApp } from "#test/session.tsx";

type App = Awaited<ReturnType<typeof launchApp>>;

const FEATURED: FeaturedWork[] = [
  { name: "suncalc" },
  { name: "Space Grotesk" },
  { name: "react-native", label: "React Native" },
  { name: "expo", label: "Expo" },
];

const press = (name: string | RegExp) => {
  fireEvent.click(screen.getByRole("button", { name }));
};

/** The rows that open a licence, by the name VoiceOver reads. */
const rowNames = (): (string | null)[] =>
  screen
    .getAllByRole("button")
    .map((button) => button.getAttribute("aria-label") ?? button.textContent)
    .filter((name) => name !== "Close" && name !== "Back, About");

/** The full list, over `list`, with `featured` naming its works. */
async function openList(
  app: App,
  { list = licences, featured = FEATURED, onOpenLicence = () => {} } = {},
): Promise<void> {
  await app.renderInApp(
    <app.ui.AcknowledgementsScreen
      closeLabel="Close"
      onClose={() => {}}
      backLabel="Back, About"
      acknowledgements={app.ui.createAcknowledgements({
        load: () => Promise.resolve(list),
        featured,
      })}
      title="All licences"
      note="Each row opens the full licence text."
      labels={labels}
      onOpenLicence={onOpenLicence}
    />,
  );
}

describe("AcknowledgementsScreen", () => {
  test("lists every work by the name a person knows it by, with its credit", async () => {
    const app = await launchApp();

    await openList(app);

    expect(rowNames()).toEqual([
      "Expo, © 2015-present 650 Industries, Inc. · MIT",
      "React Native, © Meta Platforms, Inc. · MIT, Version 0.81.0",
      "React Native, © Meta Platforms, Inc. · MIT, Version 0.83.2",
      "suncalc, MIT",
      "GeoNames, © GeoNames · CC-BY-4.0",
    ]);
  });

  test("names the versions only of a name the list holds more than once", async () => {
    const app = await launchApp();

    await openList(app);

    const exactly = { normalizer: getDefaultNormalizer({ collapseWhitespace: false }) };
    expect(screen.getByText("© Meta Platforms, Inc. · MIT\nVersion 0.83.2", exactly)).toBeTruthy();
    expect(screen.getByText("© 2015-present 650 Industries, Inc. · MIT", exactly)).toBeTruthy();
  });

  test("opens a row's licence with its index in the list", async () => {
    const app = await launchApp();
    const onOpenLicence = vi.fn();

    await openList(app, { onOpenLicence });
    press(/^React Native, .*0\.83\.2$/);

    expect(onOpenLicence).toHaveBeenCalledWith("2");
  });

  test("draws its title large over the list, in the band, and its note under the list", async () => {
    const app = await launchApp();

    await openList(app);

    const list = screen.getByTestId("flat-list");
    expect(within(list).getByRole("heading").textContent).toBe("All licences");
    expect(screen.getByTestId("scroll-header-title").textContent).toBe("All licences");
    expect(list.firstElementChild?.lastElementChild?.textContent).toBe(
      "Each row opens the full licence text.",
    );
  });

  test("draws the rows as one card, rounding the first and the last", async () => {
    const app = await launchApp();

    await openList(app);

    const slices = screen
      .getAllByRole("button", { name: /·|MIT/ })
      .map((row) => row.parentElement?.className);
    expect(slices[0]).toContain("rounded-t-2xl");
    expect(slices[2]).not.toContain("rounded");
    expect(slices[4]).toContain("rounded-b-2xl");
  });

  test("rounds the one row of a list of one on both ends", async () => {
    const app = await launchApp();

    await openList(app, { list: { works: [work("expo")], texts: ["MIT"] } });

    expect(screen.getByRole("button", { name: /^Expo/ }).parentElement?.className).toContain(
      "rounded-2xl",
    );
  });

  test("draws the sheet's back chevron and ×", async () => {
    const app = await launchApp();

    await openList(app);
    press("Back, About");

    expect(app.router.navigations).toEqual([{ to: "back" }]);
  });
});

/** The short list, over `list`, with `featured` on top. */
async function openFeatured(
  app: App,
  { list = licences, featured = FEATURED, onOpenLicence = () => {}, onOpenAll = () => {} } = {},
): Promise<void> {
  await app.renderInApp(
    <app.ui.FeaturedAcknowledgementsScreen
      closeLabel="Close"
      onClose={() => {}}
      backLabel="Back, About"
      acknowledgements={app.ui.createAcknowledgements({
        load: () => Promise.resolve(list),
        featured,
      })}
      title="Acknowledgements"
      labels={labels}
      allLabel={(count) => `All licences (${count})`}
      allNote="Every open-source package that ships inside the app."
      onOpenLicence={onOpenLicence}
      onOpenAll={onOpenAll}
    />,
  );
}

describe("FeaturedAcknowledgementsScreen", () => {
  test("puts the featured works on top in the app's order, leaving out one the list lacks", async () => {
    const app = await launchApp();

    await openFeatured(app);

    expect(rowNames()).toEqual([
      "suncalc, MIT",
      "React Native, © Meta Platforms, Inc. · MIT",
      "Expo, © 2015-present 650 Industries, Inc. · MIT",
      "All licences (5)",
    ]);
  });

  test("opens the newest version of a featured name the list holds more than once", async () => {
    const app = await launchApp();
    const onOpenLicence = vi.fn();

    await openFeatured(app, { onOpenLicence });
    press(/^React Native/);

    expect(onOpenLicence).toHaveBeenCalledWith("2");
  });

  test("ranks a release above its pre-release, and leaves out build metadata", async () => {
    const app = await launchApp();
    const onOpenLicence = vi.fn();
    const list = {
      works: [
        work("expo", { versions: ["58.0.0-rc.2"] }),
        work("expo", { versions: ["57.0.1", "58.0.0+build.1"] }),
        work("expo", { versions: [] }),
        work("expo", { versions: ["58.0.0-beta-1"] }),
      ],
      texts: ["MIT"],
    };

    await openFeatured(app, { list, onOpenLicence });
    press(/^Expo/);

    expect(onOpenLicence).toHaveBeenCalledWith("1");
  });

  test("opens every licence from the row under the featured ones, with its note", async () => {
    const app = await launchApp();
    const onOpenAll = vi.fn();

    await openFeatured(app, { onOpenAll });
    press("All licences (5)");

    expect(onOpenAll).toHaveBeenCalledOnce();
    expect(screen.getByText("Every open-source package that ships inside the app.")).toBeTruthy();
  });

  test("draws only the row to every licence without featured works", async () => {
    const app = await launchApp();

    await openFeatured(app, { featured: [] });

    expect(rowNames()).toEqual(["All licences (5)"]);
    expect(screen.getAllByRole("list")).toHaveLength(1);
  });

  test("draws its title large, and no row until the list loads", async () => {
    const app = await launchApp();

    await app.renderInApp(
      <app.ui.FeaturedAcknowledgementsScreen
        closeLabel="Close"
        onClose={() => {}}
        acknowledgements={app.ui.createAcknowledgements({ load: () => new Promise(() => {}) })}
        title="Acknowledgements"
        labels={labels}
        allLabel={(count) => `All licences (${count})`}
        onOpenLicence={() => {}}
        onOpenAll={() => {}}
      />,
    );

    expect(screen.getAllByRole("heading")[0]?.textContent).toBe("Acknowledgements");
    expect(rowNames()).toEqual([]);
  });
});
