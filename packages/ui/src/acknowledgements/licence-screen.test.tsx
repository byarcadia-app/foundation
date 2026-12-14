import { screen, within } from "@testing-library/react";
import { describe, expect, test } from "vite-plus/test";

import type { Acknowledgements } from "#src/index.ts";
import { labels, licences, work } from "#test/acknowledgements.ts";
import { launchApp } from "#test/session.tsx";

type App = Awaited<ReturnType<typeof launchApp>>;

type Open = {
  entry: string | string[] | undefined;
  list?: Acknowledgements;
  load?: () => Promise<Acknowledgements>;
  hasNotFound?: boolean;
};

async function openLicence(
  app: App,
  { entry, list = licences, load = () => Promise.resolve(list), hasNotFound = true }: Open,
): Promise<void> {
  await app.renderInApp(
    <app.ui.LicenceScreen
      closeLabel="Close"
      onClose={() => {}}
      backLabel="Back"
      acknowledgements={app.ui.createAcknowledgements({
        load,
        featured: [{ name: "react-native", label: "React Native" }],
        onError: app.errors.onError,
      })}
      entry={entry}
      labels={labels}
      standardNote={(name, licence) =>
        `${name} names the ${licence} licence but ships no copy of it.`
      }
      {...(hasNotFound ? { notFound: <span data-testid="not-found" /> } : {})}
    />,
  );
}

/** The paragraphs of the licence text, each its own text. */
const paragraphs = (): HTMLElement[] => [
  ...document.querySelectorAll<HTMLElement>("[data-selectable]"),
];

describe("LicenceScreen", () => {
  test("draws the work's name large and in the band, with its credit and versions", async () => {
    const app = await launchApp();

    await openLicence(app, { entry: "2" });

    const content = screen.getByTestId("scroll-view");
    expect(within(content).getByRole("heading", { hidden: true }).textContent).toBe("React Native");
    expect(screen.getByTestId("scroll-header-title").textContent).toBe("React Native");
    expect(screen.getByText("© Meta Platforms, Inc. · MIT")).toBeTruthy();
    expect(screen.getByText("Version 0.83.2")).toBeTruthy();
  });

  test("wraps the text's hard-wrapped lines into paragraphs, each one selectable for a copy", async () => {
    const app = await launchApp();

    await openLicence(app, {
      entry: "0",
      list: {
        works: [work("expo")],
        texts: ["MIT License\n\nPermission is\nhereby granted.\n  \nTHE SOFTWARE"],
      },
    });

    expect(paragraphs().map((paragraph) => paragraph.textContent)).toEqual([
      "MIT License",
      "Permission is hereby granted.",
      "THE SOFTWARE",
    ]);
    expect(paragraphs().every((paragraph) => paragraph.dataset.selectable === "true")).toBe(true);
  });

  test("keeps each copyright notice and each item of a list of conditions on its own line", async () => {
    const app = await launchApp();
    const text = [
      "Copyright (c) 2026, Ada\nAll rights reserved.\nCopyright 2027 Bea",
      "the above\ncopyright notice. THE\nCOPYRIGHT HOLDERS",
      "if:\n* one is\n  met;\n2. two is met.",
    ].join("\n\n");

    await openLicence(app, { entry: "0", list: { works: [work("expo")], texts: [text] } });

    expect(paragraphs().map((paragraph) => paragraph.textContent)).toEqual([
      "Copyright (c) 2026, Ada\nAll rights reserved.\nCopyright 2027 Bea",
      "the above copyright notice. THE COPYRIGHT HOLDERS",
      "if:\n* one is met;\n2. two is met.",
    ]);
  });

  test("says when the text is the licence's standard one, and names the licence alone without a holder", async () => {
    const app = await launchApp();

    await openLicence(app, { entry: "3" });

    expect(screen.getByText("suncalc names the MIT licence but ships no copy of it.")).toBeTruthy();
    expect(screen.getByText("MIT")).toBeTruthy();
  });

  test("draws no versions for a work that ships as a file", async () => {
    const app = await launchApp();

    await openLicence(app, { entry: "4" });

    expect(screen.queryByText(/^Versions? /)).toBeNull();
    expect(screen.queryByText(/ships no copy/)).toBeNull();
  });

  test.each([["5"], ["-1"], ["1.5"], ["01"], [""], [["1"]], [undefined]])(
    "renders notFound once the list holds no work at entry %j",
    async (entry) => {
      const app = await launchApp();

      await openLicence(app, { entry });

      expect(screen.getByTestId("not-found")).toBeTruthy();
      expect(screen.queryByRole("button", { name: "Close" })).toBeNull();
    },
  );

  test("draws an empty sheet for a work the list lacks without notFound", async () => {
    const app = await launchApp();

    await openLicence(app, { entry: "9", hasNotFound: false });

    expect(screen.getByRole("button", { name: "Close" })).toBeTruthy();
    expect(paragraphs()).toEqual([]);
  });

  test("waits for the list before it renders notFound", async () => {
    const app = await launchApp();

    await openLicence(app, { entry: "9", load: () => new Promise(() => {}) });

    expect(screen.queryByTestId("not-found")).toBeNull();
    expect(screen.getByRole("button", { name: "Close" })).toBeTruthy();
  });

  test("draws an empty sheet, not notFound, when the list fails to load", async () => {
    const app = await launchApp();

    await openLicence(app, { entry: "0", load: () => Promise.reject(new Error("no list")) });

    expect(screen.queryByTestId("not-found")).toBeNull();
    expect(app.errors.reported).toHaveLength(1);
  });
});
