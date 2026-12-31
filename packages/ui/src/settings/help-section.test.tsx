import { act, fireEvent, screen } from "@testing-library/react";
import { describe, expect, test } from "vite-plus/test";

import type { HelpSectionClassNames, HelpSectionLabels } from "#src/index.ts";
import { launchApp } from "#test/session.tsx";

type App = Awaited<ReturnType<typeof launchApp>>;

const labels: HelpSectionLabels = {
  rate: "Rate Cardpost",
  share: "Share Cardpost",
  shareMessage: "Cards for the people you love",
  contact: "Contact support",
  opensOutside: "Opens outside the app",
  mailSubject: "Cardpost feedback",
  mailBody: (version) => `Version ${version}`,
  noMail: "No mail account",
};

const application = { nativeApplicationVersion: "1.4", nativeBuildVersion: "37" };

/** The title of each row of the card, in order. */
const rowTitles = () =>
  [...screen.getByRole("list").querySelectorAll("[role]")].map((row) => row.textContent);

/** Lets a promise the section did not await settle. */
const settle = () => act(() => new Promise<void>((resolve) => setTimeout(resolve, 0)));

const renderSection = (app: App, appStoreId?: string, classNames?: HelpSectionClassNames) =>
  app.renderInApp(
    <app.ui.HelpSection
      supportAddress="help@byarcadia.app"
      appStoreId={appStoreId}
      application={application}
      labels={labels}
      {...(classNames !== undefined && { classNames })}
    />,
  );

/** The classes of the card, its hairlines, its rows and their titles. */
const cardClasses = () => ({
  card: screen.getByRole("list").className,
  separators: [...document.querySelectorAll("hr")].map((separator) => separator.className),
  rows: [...screen.getByRole("list").querySelectorAll("[role]")].map((row) => row.className),
  titles: [labels.rate, labels.share, labels.contact].map(
    (title) => screen.getByText(title).className,
  ),
});

describe("HelpSection", () => {
  test("shows Rate, Share and Contact support with an App Store id, and Contact alone without", async () => {
    const app = await launchApp();

    const { unmount } = await renderSection(app, "6740000000");
    expect(rowTitles()).toEqual(["Rate Cardpost", "Share Cardpost", "Contact support"]);
    unmount();

    await renderSection(app);
    expect(rowTitles()).toEqual(["Contact support"]);
  });

  test("puts each of testIDs on its row, and none on a row without one", async () => {
    const app = await launchApp();

    await app.renderInApp(
      <app.ui.HelpSection
        supportAddress="help@byarcadia.app"
        appStoreId="6740000000"
        application={application}
        labels={labels}
        testIDs={{ rate: "settings.rate", contact: "settings.contact" }}
      />,
    );

    expect(screen.getByTestId("settings.rate")).toBe(
      screen.getByRole("link", { name: "Rate Cardpost" }),
    );
    expect(screen.getByTestId("settings.contact")).toBe(
      screen.getByRole("link", { name: "Contact support" }),
    );
    expect(screen.getByRole("button", { name: "Share Cardpost" }).dataset.testid).toBeUndefined();
  });

  test("marks Rate and Contact as links that leave the app", async () => {
    const app = await launchApp();

    await renderSection(app, "6740000000");

    const rate = screen.getByRole("link", { name: "Rate Cardpost" });
    expect(rate.getAttribute("aria-description")).toBe("Opens outside the app");
    expect(screen.getByRole("link", { name: "Contact support" })).toBeDefined();
  });

  test("Rate opens the App Store's review page", async () => {
    const app = await launchApp();

    await renderSection(app, "6740000000");
    fireEvent.click(screen.getByRole("link", { name: "Rate Cardpost" }));

    expect(app.openedUrls).toEqual([
      "itms-apps://apps.apple.com/app/id6740000000?action=write-review",
    ]);
  });

  test("Share shares the message with the App Store page", async () => {
    const app = await launchApp();

    await renderSection(app, "6740000000");
    fireEvent.click(screen.getByRole("button", { name: "Share Cardpost" }));

    expect(app.shared).toEqual([
      { message: "Cards for the people you love", url: "https://apps.apple.com/app/id6740000000" },
    ]);
  });

  test("reports a share sheet that fails as ui.helpSection.share", async () => {
    const app = await launchApp();
    const failure = new Error("share failed");
    app.setShareFailure(failure);

    await renderSection(app, "6740000000");
    fireEvent.click(screen.getByRole("button", { name: "Share Cardpost" }));
    await settle();

    expect(app.errors.reported).toEqual([{ cause: failure, operation: "ui.helpSection.share" }]);
  });

  test("Contact writes to the address with the version and build in the body", async () => {
    const app = await launchApp();

    await renderSection(app);
    fireEvent.click(screen.getByRole("link", { name: "Contact support" }));

    expect(app.openedUrls).toEqual([
      "mailto:help@byarcadia.app?subject=Cardpost%20feedback&body=Version%201.4%20(37)",
    ]);
  });

  test("shows the address in a notice when no mail account answers", async () => {
    const app = await launchApp();
    app.setCanOpenUrls(false);

    await renderSection(app);
    fireEvent.click(screen.getByRole("link", { name: "Contact support" }));
    await settle();

    expect(app.shownAlerts).toEqual([
      {
        title: "No mail account",
        message: "help@byarcadia.app",
        buttons: [{ text: "Done", onPress: undefined }],
      },
    ]);
    expect(app.errors.reported).toEqual([]);
  });

  test("names the notice's button with noMailDismiss", async () => {
    const app = await launchApp();
    app.setCanOpenUrls(false);

    await app.renderInApp(
      <app.ui.HelpSection
        supportAddress="help@byarcadia.app"
        application={application}
        labels={{ ...labels, noMailDismiss: "OK" }}
      />,
    );
    fireEvent.click(screen.getByRole("link", { name: "Contact support" }));
    await settle();

    expect(app.shownAlerts.map(({ buttons }) => buttons.map(({ text }) => text))).toEqual([["OK"]]);
  });

  test("merges classNames over ui's own on its card, hairlines, rows and titles", async () => {
    const app = await launchApp();

    await renderSection(app, "6740000000", {
      row: "min-h-[50px]",
      title: "font-serif",
      card: "rounded-[22px]",
      separator: "ml-4",
    });

    const row = "gap-x-3 px-4 py-2.5 min-h-[50px]";
    const title = "text-[17px] leading-[22px] text-foreground font-serif";
    expect(cardClasses()).toEqual({
      card: "rounded-[22px]",
      separators: ["ml-4", "ml-4"],
      rows: [row, row, row],
      titles: [title, title, title],
    });
  });

  test("keeps ui's classes without classNames", async () => {
    const app = await launchApp();

    await renderSection(app, "6740000000");

    const row = "min-h-[52px] gap-x-3 px-4 py-2.5";
    const title = "text-[17px] leading-[22px] text-foreground";
    expect(cardClasses()).toEqual({
      card: "rounded-2xl",
      separators: ["", ""],
      rows: [row, row, row],
      titles: [title, title, title],
    });
  });
});
