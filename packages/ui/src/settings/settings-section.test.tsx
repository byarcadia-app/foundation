import { act, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import type { ReactNode } from "react";
import { describe, expect, expectTypeOf, test, vi } from "vite-plus/test";

import { launchApp } from "#test/session.tsx";

type Ui = Awaited<ReturnType<typeof launchApp>>["ui"];

/** A row by its title, the start of the name VoiceOver reads with what follows it. */
const row = (title: string): HTMLElement => screen.getByLabelText(new RegExp(`^${title}`));

/** The classes of the element that holds `text`. */
const classesOf = (text: string): string => screen.getByText(text).className;

/** The text of each part of a row, in order. */
const texts = (element: HTMLElement) => [...element.children].map((child) => child.textContent);

/** The app's palette in light and in dark. */
const PALETTE = {
  light: {
    "--color-surface-tertiary": "tertiary-in-light",
    "--color-muted": "muted-in-light",
    "--color-foreground": "ink-in-light",
    "--color-background": "ground-in-light",
  },
  dark: {
    "--color-surface-tertiary": "tertiary-in-dark",
    "--color-muted": "muted-in-dark",
    "--color-foreground": "ink-in-dark",
    "--color-background": "ground-in-dark",
  },
};

/** The colours the one switch on screen draws. */
const drawnColors = () => ({
  track: screen.getByTestId("switch").dataset.color,
  thumb: screen.getByTestId("switch-thumb").dataset.color,
});

describe("SettingsSection", () => {
  test("draws its title as a header over the card, and its note under it", async () => {
    const { ui, renderInApp } = await launchApp();

    await renderInApp(
      <ui.SettingsSection title="Reminders" note="Sent at sunrise and sunset.">
        <ui.SettingsRow key="a" title="Morning" />
      </ui.SettingsSection>,
    );

    expect(screen.getByRole("heading").textContent).toBe("Reminders");
    expect(screen.getByRole("list").nextElementSibling?.textContent).toBe(
      "Sent at sunrise and sunset.",
    );
  });

  test("puts a hairline between two rows, and drops a null row with its hairline", async () => {
    const { ui, renderInApp } = await launchApp();

    await renderInApp(
      <ui.SettingsSection>
        <ui.SettingsRow key="rate" title="Rate" />
        {null}
        <ui.SettingsRow key="contact" title="Contact" />
      </ui.SettingsSection>,
    );

    const card = screen.getByRole("list");
    expect([...card.children].map((child) => child.tagName)).toEqual(["DIV", "HR", "DIV"]);
    expect(screen.queryByRole("heading")).toBeNull();
  });
});

describe("classNames on a section and its row", () => {
  test("reach the card, the hairline, the title and the subtitle", async () => {
    const { ui, renderInApp } = await launchApp();

    await renderInApp(
      <ui.SettingsSection classNames={{ card: "rounded-[22px]", separator: "h-[0.5px]" }}>
        <ui.SettingsRow
          key="a"
          title="Morning"
          subtitle="At sunrise"
          classNames={{ title: "font-serif", subtitle: "text-accent" }}
        />
        <ui.SettingsRow key="b" title="Evening" />
      </ui.SettingsSection>,
    );

    expect(screen.getByRole("list").className).toBe("rounded-[22px]");
    expect(document.querySelector("hr")?.className).toBe("h-[0.5px]");
    expect(classesOf("Morning")).toBe("text-[17px] leading-[22px] text-foreground font-serif");
    expect(classesOf("At sunrise")).toBe("text-[13px] leading-[18px] text-accent");
  });
});

describe("SettingsRow", () => {
  test("draws the title in the theme's link colour for an action row", async () => {
    const { ui, renderInApp } = await launchApp();

    await renderInApp(
      <>
        <ui.SettingsRow title="Restore purchase" variant="link" />
        <ui.SettingsRow title="Language" />
      </>,
    );

    expect(classesOf("Restore purchase")).toContain("text-link");
    expect(classesOf("Restore purchase")).not.toContain("text-foreground");
    expect(classesOf("Language")).toContain("text-foreground");
  });

  test("draws a value beside the title, and under it when stacked", async () => {
    const { ui, renderInApp } = await launchApp();

    await renderInApp(
      <>
        <ui.SettingsRow title="Language" value="English" isStacked={false} />
        <ui.SettingsRow title="Theme" value="Dark" isStacked />
      </>,
    );

    expect(texts(row("Language"))).toEqual(["Language", "English"]);
    expect(texts(row("Theme"))).toEqual(["ThemeDark"]);
  });

  test("takes no value without saying whether it stacks", async () => {
    const { ui } = await launchApp();

    // @ts-expect-error A value goes with isStacked.
    expectTypeOf(<ui.SettingsRow title="Language" value="English" />).toBeObject();
  });

  test("draws the chevron to push, the ↗ to leave, and no mark by default", async () => {
    const app = await launchApp();

    await app.renderInApp(
      <>
        <app.ui.SettingsRow title="Reminders" suffix="push" />
        <app.ui.SettingsRow title="Privacy" suffix="out" />
        <app.ui.SettingsRow title="Share" />
      </>,
    );

    expect(row("Reminders").querySelector('[data-slot="chevron"]')).not.toBeNull();
    expect(row("Privacy").querySelector('[data-slot="suffix"]')).not.toBeNull();
    expect(new Set(app.symbols.rendered.map((symbol) => symbol.name))).toEqual(
      new Set(["arrow.up.right"]),
    );
    expect(row("Share").querySelector('[data-slot="suffix"]')).toBeNull();
  });

  test("is named by its title, subtitle and value, never by a symbol it draws", async () => {
    const { ui, renderInApp } = await launchApp();

    await renderInApp(
      <>
        <ui.SettingsRow
          title="App language"
          value="Polski"
          isStacked={false}
          icon="globe"
          suffix="out"
          onPress={() => {}}
        />
        <ui.SettingsRow
          title="Preset"
          subtitle="Used for new tapes"
          value="General"
          isStacked
          control={<ui.IconSymbol name="chevron.up.chevron.down" />}
        />
      </>,
    );

    expect(
      screen.getAllByRole("button").map((button) => button.getAttribute("aria-label")),
    ).toEqual(["App language, Polski", "Preset, Used for new tapes, General"]);
  });

  test("merges the app's row class over its own", async () => {
    const { ui, renderInApp } = await launchApp();

    await renderInApp(
      <ui.SettingsRow title="Rate" classNames={{ row: "py-3 active:opacity-60" }} />,
    );

    expect(row("Rate").className).toBe("min-h-[52px] gap-x-3 px-4 py-3 active:opacity-60");
  });

  test("draws its icon at the head in accent", async () => {
    const app = await launchApp();

    await app.renderInApp(<app.ui.SettingsRow title="Haptics" icon="sparkle" />);

    expect(row("Haptics").firstElementChild?.getAttribute("data-slot")).toBe("prefix");
    expect(app.symbols.rendered.at(-1)).toMatchObject({
      name: "sparkle",
      tintColor: app.themeValue("accent"),
    });
  });

  test("calls onPress, and carries the role, label and hint VoiceOver reads", async () => {
    const { ui, renderInApp } = await launchApp();
    const onPress = vi.fn();

    await renderInApp(
      <ui.SettingsRow
        title="Rate"
        suffix="out"
        accessibilityRole="link"
        accessibilityLabel="Rate the app"
        accessibilityHint="Opens outside the app"
        onPress={onPress}
      />,
    );
    const link = screen.getByRole("link", { name: "Rate the app" });
    fireEvent.click(link);

    expect(onPress).toHaveBeenCalledOnce();
    expect(link.getAttribute("aria-description")).toBe("Opens outside the app");
  });
});

describe("testID", () => {
  test("names the pressable of a SettingsRow and of a SwitchRow, whatever their labels say", async () => {
    const { ui, renderInApp } = await launchApp();
    const onPress = vi.fn();
    const onToggle = vi.fn();

    await renderInApp(
      <>
        <ui.SettingsRow
          testID="settings.calibration"
          title="Calibration"
          value="0.0 dB"
          isStacked={false}
          onPress={onPress}
        />
        <ui.SwitchRow testID="settings.haptics" label="Haptics" value={false} onToggle={onToggle} />
      </>,
    );
    const calibration = screen.getByTestId("settings.calibration");
    const haptics = screen.getByTestId("settings.haptics");
    fireEvent.click(calibration);
    fireEvent.click(haptics);

    expect(calibration).toBe(screen.getByRole("button", { name: "Calibration, 0.0 dB" }));
    expect(haptics).toBe(screen.getByRole("switch", { name: "Haptics" }));
    expect(onPress).toHaveBeenCalledOnce();
    expect(onToggle).toHaveBeenCalledExactlyOnceWith(true);
  });
});

describe("a disabled SettingsRow", () => {
  test("takes no press, is dimmed for VoiceOver and mutes its title", async () => {
    const { ui, renderInApp } = await launchApp();
    const onPress = vi.fn();

    await renderInApp(<ui.SettingsRow title="Copy now" isDisabled onPress={onPress} />);
    fireEvent.click(row("Copy now"));

    expect(onPress).not.toHaveBeenCalled();
    expect(row("Copy now").getAttribute("aria-disabled")).toBe("true");
    expect(classesOf("Copy now")).toBe("text-[17px] leading-[22px] text-muted");
  });

  test("mutes a link title too", async () => {
    const { ui, renderInApp } = await launchApp();

    await renderInApp(<ui.SettingsRow title="Restore purchase" variant="link" isDisabled />);

    expect(classesOf("Restore purchase")).toContain("text-muted");
    expect(classesOf("Restore purchase")).not.toContain("text-link");
  });

  test("stays a button with no onPress, so VoiceOver reads a dimmed button", async () => {
    const { ui, renderInApp } = await launchApp();

    await renderInApp(<ui.SettingsRow title="Copy now" isDisabled />);

    const button = screen.getByRole("button", { name: "Copy now" });
    expect(button.getAttribute("aria-disabled")).toBe("true");
  });

  test("says nothing of it, and keeps its classes, while enabled", async () => {
    const { ui, renderInApp } = await launchApp();

    await renderInApp(<ui.SettingsRow title="Copy now" isDisabled={false} onPress={() => {}} />);

    expect(row("Copy now").getAttribute("aria-disabled")).toBeNull();
    expect(classesOf("Copy now")).toBe("text-[17px] leading-[22px] text-foreground");
  });
});

describe("a SettingsRow that only states a value", () => {
  test("reads as text, named by its title and value", async () => {
    const { ui, renderInApp } = await launchApp();

    await renderInApp(<ui.SettingsRow title="Last copy" value="Dec 12" isStacked={false} />);

    expect(screen.getByRole("text", { name: "Last copy, Dec 12" })).toBeDefined();
    expect(screen.queryByRole("button")).toBeNull();
  });

  test("keeps the role the app names", async () => {
    const { ui, renderInApp } = await launchApp();

    await renderInApp(<ui.SettingsRow title="Terms" accessibilityRole="link" />);

    expect(screen.getByRole("link", { name: "Terms" })).toBeDefined();
  });

  test("reads as text with a control that is only drawn, where the app says so", async () => {
    const { ui, renderInApp } = await launchApp();

    await renderInApp(
      <ui.SettingsRow
        title="Last copy"
        control={<span data-testid="placeholder" />}
        accessibilityLabel="Last copy, loading"
        accessibilityRole="text"
      />,
    );

    expect(screen.getByRole("text", { name: "Last copy, loading" })).toBeDefined();
    expect(screen.getByTestId("placeholder")).toBeDefined();
    expect(screen.queryByRole("button")).toBeNull();
  });

  test("stays a button with a control", async () => {
    const { ui, renderInApp } = await launchApp();

    await renderInApp(
      <ui.SettingsRow title="Preset" control={<ui.IconSymbol name="chevron.up.chevron.down" />} />,
    );

    expect(screen.getByRole("button", { name: "Preset" })).toBeDefined();
  });
});

/** A switch row over the app's state, as a settings screen holds it. */
function HapticsSwitch({
  ui,
  onToggle,
}: {
  ui: Ui;
  onToggle?: (next: boolean) => void;
}): ReactNode {
  const [isOn, setIsOn] = useState(false);
  return (
    <ui.SwitchRow
      label="Haptics"
      hint="Plays a tap on each press"
      icon="sparkle"
      value={isOn}
      onToggle={(next) => {
        onToggle?.(next);
        setIsOn(next);
      }}
    />
  );
}

/** A switch row with a colour of its own off and on, over the app's state. */
function RecolouredSwitch({ ui }: { ui: Ui }): ReactNode {
  const [isOn, setIsOn] = useState(false);
  return (
    <ui.SwitchRow
      label="Wi-Fi only"
      offColors={{ track: "--color-surface-tertiary" }}
      onColors={{ track: "--color-foreground" }}
      value={isOn}
      onToggle={setIsOn}
    />
  );
}

describe("SwitchRow", () => {
  test("is one switch for VoiceOver, named by its label, with its hint and state", async () => {
    const { ui, renderInApp } = await launchApp();

    await renderInApp(<HapticsSwitch ui={ui} />);

    const toggle = screen.getByRole("switch", { name: "Haptics" });
    expect(toggle.getAttribute("aria-checked")).toBe("false");
    expect(toggle.getAttribute("aria-description")).toBe("Plays a tap on each press");
    expect(screen.getByTestId("switch").getAttribute("aria-hidden")).toBe("true");
  });

  test("toggles from a tap on the row or on the switch, then plays the selection haptic", async () => {
    const app = await launchApp();
    const told: boolean[] = [];

    await app.renderInApp(
      <HapticsSwitch
        ui={app.ui}
        onToggle={(next) => {
          told.push(next);
          expect(app.haptics.played).toHaveLength(told.length - 1);
        }}
      />,
    );
    fireEvent.click(screen.getByRole("switch", { name: "Haptics" }));
    expect(screen.getByRole("switch").getAttribute("aria-checked")).toBe("true");
    fireEvent.click(screen.getByTestId("switch"));

    expect(told).toEqual([true, false]);
    expect(screen.getByRole("switch").getAttribute("aria-checked")).toBe("false");
    expect(app.haptics.played).toEqual(["selection", "selection"]);
  });

  test("hands the app's classes to the row, the title, the switch and its thumb", async () => {
    const { ui, renderInApp } = await launchApp();

    await renderInApp(
      <ui.SwitchRow
        label="Wi-Fi only"
        classNames={{
          row: "min-h-[50px]",
          title: "font-serif",
          switch: "h-[31px] w-[51px]",
          thumb: "h-[27px] w-[27px]",
        }}
        value={false}
        onToggle={() => {}}
      />,
    );

    expect(screen.getByRole("switch").className).toBe("gap-x-3 px-4 py-2.5 min-h-[50px]");
    expect(classesOf("Wi-Fi only")).toBe("text-[17px] leading-[22px] text-foreground font-serif");
    expect(screen.getByTestId("switch").className).toBe("h-[31px] w-[51px]");
    expect(screen.getByTestId("switch-thumb").className).toBe("h-[27px] w-[27px]");
  });

  test("keeps the default classes, and adds none to the switch or its thumb, without classNames", async () => {
    const { ui, renderInApp } = await launchApp();

    await renderInApp(<ui.SwitchRow label="Wi-Fi only" value={false} onToggle={() => {}} />);

    expect(screen.getByRole("switch").className).toBe("min-h-[52px] gap-x-3 px-4 py-2.5");
    expect(classesOf("Wi-Fi only")).toBe("text-[17px] leading-[22px] text-foreground");
    expect(screen.getByTestId("switch").className).toBe("");
    expect(screen.getByTestId("switch-thumb").className).toBe("");
  });

  test("draws an off track and thumb in the palette tokens offColors names", async () => {
    const app = await launchApp();
    app.setCSSVariables(PALETTE);

    await app.renderInApp(
      <app.ui.SwitchRow
        label="Wi-Fi only"
        offColors={{ track: "--color-surface-tertiary", thumb: "--color-muted" }}
        value={false}
        onToggle={() => {}}
      />,
    );

    expect(drawnColors()).toEqual({ track: "tertiary-in-light", thumb: "muted-in-light" });
  });

  test.each([
    {
      part: "track",
      offColors: { track: "--color-surface-tertiary" },
      drawn: { track: "tertiary-in-light", thumb: "white" },
    },
    {
      part: "thumb",
      offColors: { thumb: "--color-muted" },
      drawn: { track: "theme(default)", thumb: "muted-in-light" },
    },
  ] as const)("colours the $part alone, and leaves the other its own", async (named) => {
    const app = await launchApp();
    app.setCSSVariables(PALETTE);

    await app.renderInApp(
      <app.ui.SwitchRow
        label="Wi-Fi only"
        offColors={named.offColors}
        value={false}
        onToggle={() => {}}
      />,
    );

    expect(drawnColors()).toEqual(named.drawn);
  });

  test("keeps the on colours under offColors", async () => {
    const app = await launchApp();
    app.setCSSVariables(PALETTE);

    await app.renderInApp(
      <app.ui.SwitchRow
        label="Wi-Fi only"
        offColors={{ track: "--color-surface-tertiary", thumb: "--color-muted" }}
        value
        onToggle={() => {}}
      />,
    );

    expect(drawnColors()).toEqual({
      track: "theme(accent)",
      thumb: "theme(accent-foreground)",
    });
  });

  test.each([
    { value: false, drawn: { track: "theme(default)", thumb: "white" } },
    { value: true, drawn: { track: "theme(accent)", thumb: "theme(accent-foreground)" } },
  ])("leaves the switch to HeroUI without offColors, value $value", async ({ value, drawn }) => {
    const app = await launchApp();
    app.setCSSVariables(PALETTE);

    await app.renderInApp(
      <app.ui.SwitchRow label="Wi-Fi only" value={value} onToggle={() => {}} />,
    );

    expect(drawnColors()).toEqual(drawn);
    expect(screen.getByTestId("switch").dataset.animation).toBeUndefined();
    expect(screen.getByTestId("switch-thumb").dataset.animation).toBeUndefined();
  });

  test("follows a change of colour scheme with its off colours", async () => {
    const app = await launchApp();
    app.setCSSVariables(PALETTE);

    await app.renderInApp(
      <app.ui.SwitchRow
        label="Wi-Fi only"
        offColors={{ track: "--color-surface-tertiary", thumb: "--color-muted" }}
        value={false}
        onToggle={() => {}}
      />,
    );
    act(() => {
      app.paintTheme("dark");
    });

    expect(drawnColors()).toEqual({ track: "tertiary-in-dark", thumb: "muted-in-dark" });
  });

  test("leaves a part its own colour for a token the theme does not set", async () => {
    const { ui, renderInApp } = await launchApp();

    await renderInApp(
      <ui.SwitchRow
        label="Wi-Fi only"
        offColors={{ track: "--color-missing", thumb: "--color-missing" }}
        value={false}
        onToggle={() => {}}
      />,
    );

    expect(drawnColors()).toEqual({ track: "theme(default)", thumb: "white" });
  });

  test("draws an on track and thumb in the palette tokens onColors names", async () => {
    const app = await launchApp();
    app.setCSSVariables(PALETTE);

    await app.renderInApp(
      <app.ui.SwitchRow
        label="Wi-Fi only"
        onColors={{ track: "--color-foreground", thumb: "--color-background" }}
        value
        onToggle={() => {}}
      />,
    );

    expect(drawnColors()).toEqual({ track: "ink-in-light", thumb: "ground-in-light" });
  });

  test.each([
    {
      part: "track",
      onColors: { track: "--color-foreground" },
      drawn: { track: "ink-in-light", thumb: "theme(accent-foreground)" },
    },
    {
      part: "thumb",
      onColors: { thumb: "--color-background" },
      drawn: { track: "theme(accent)", thumb: "ground-in-light" },
    },
  ] as const)("colours the on $part alone, and leaves the other its own", async (named) => {
    const app = await launchApp();
    app.setCSSVariables(PALETTE);

    await app.renderInApp(
      <app.ui.SwitchRow label="Wi-Fi only" onColors={named.onColors} value onToggle={() => {}} />,
    );

    expect(drawnColors()).toEqual(named.drawn);
  });

  test("keeps the off colours under onColors", async () => {
    const app = await launchApp();
    app.setCSSVariables(PALETTE);

    await app.renderInApp(
      <app.ui.SwitchRow
        label="Wi-Fi only"
        onColors={{ track: "--color-foreground", thumb: "--color-background" }}
        value={false}
        onToggle={() => {}}
      />,
    );

    expect(drawnColors()).toEqual({ track: "theme(default)", thumb: "white" });
  });

  test("draws both onColors and offColors on the part each names", async () => {
    const app = await launchApp();
    app.setCSSVariables(PALETTE);

    await app.renderInApp(<RecolouredSwitch ui={app.ui} />);
    const off = drawnColors().track;
    fireEvent.click(screen.getByRole("switch", { name: "Wi-Fi only" }));

    expect([off, drawnColors().track]).toEqual(["tertiary-in-light", "ink-in-light"]);
  });

  test("follows a change of colour scheme with its on colours", async () => {
    const app = await launchApp();
    app.setCSSVariables(PALETTE);

    await app.renderInApp(
      <app.ui.SwitchRow
        label="Wi-Fi only"
        onColors={{ track: "--color-foreground", thumb: "--color-background" }}
        value
        onToggle={() => {}}
      />,
    );
    act(() => {
      app.paintTheme("dark");
    });

    expect(drawnColors()).toEqual({ track: "ink-in-dark", thumb: "ground-in-dark" });
  });

  test("leaves an on part its own colour for a token the theme does not set", async () => {
    const { ui, renderInApp } = await launchApp();

    await renderInApp(
      <ui.SwitchRow
        label="Wi-Fi only"
        onColors={{ track: "--color-missing", thumb: "--color-missing" }}
        value
        onToggle={() => {}}
      />,
    );

    expect(drawnColors()).toEqual({ track: "theme(accent)", thumb: "theme(accent-foreground)" });
  });

  test("throws an error that names it and UiProvider when rendered outside the provider", async () => {
    const { ui } = await launchApp();

    expect(() =>
      render(<ui.SwitchRow label="Haptics" value={false} onToggle={() => {}} />),
    ).toThrow(/SwitchRow is used outside UiProvider/);
  });
});
