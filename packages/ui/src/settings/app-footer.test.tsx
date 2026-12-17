import { render, screen } from "@testing-library/react";
import { describe, expect, test } from "vite-plus/test";

import { launchApp } from "#test/session.tsx";

describe("AppFooter", () => {
  test("draws the version line from the installed version and build, then the maker, outside UiProvider", async () => {
    const { ui } = await launchApp();

    const { container } = render(
      <ui.AppFooter
        application={{ nativeApplicationVersion: "1.4", nativeBuildVersion: "37" }}
        versionLabel={({ version, build }) => `Cardpost ${version} (${build})`}
        maker="Made by byArcadia"
      />,
    );

    expect(
      [...(container.firstElementChild?.children ?? [])].map((line) => line.textContent),
    ).toEqual(["Cardpost 1.4 (37)", "Made by byArcadia"]);
    expect(screen.getByText("Made by byArcadia").className).toContain("text-muted");
  });
});
