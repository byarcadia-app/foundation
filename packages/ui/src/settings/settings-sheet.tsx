import { cn } from "heroui-native";
import { useMemo } from "react";
import type { ReactNode, RefObject } from "react";
import { Text } from "react-native";
import type { ViewInstance } from "react-native";

import { IconButton } from "#src/buttons/icon-button.tsx";
import { useUi } from "#src/provider/ui-provider.tsx";
import { ScreenLayout } from "#src/screen/screen-layout.tsx";
import type { HeaderEdge } from "#src/screen/soft-edge.tsx";

import { LargeTitleProvider, SheetBand, useLargeTitle, useSheetTitle } from "./sheet-band.tsx";

/** The sheet's gutter, then the gap between the content's children, as whole literals. */
const CONTENT = {
  base: "px-4 pt-2",
  "14": "px-4 pt-2 gap-3.5",
  "18": "px-4 pt-2 gap-[18px]",
  "20": "px-4 pt-2 gap-5",
  "22": "px-4 pt-2 gap-[22px]",
} as const;

/** The points between a sheet's children; `base` keeps the layout's own gap. */
export type SettingsSheetGap = keyof typeof CONTENT;

/** What a scroll view that is the content itself carries: the `sheet` gutter, bottom inset and top gap. */
export const settingsContentClasses = "px-4 pt-2 pb-safe-offset-8";

/** A sheet's parts that take classes, merged over ui's own with HeroUI's `cn`. */
export type SettingsSheetClassNames = {
  /** The large title the sheet draws from `title`. */
  title?: string | undefined;
};

/** Where the title goes: drawn large by the sheet, or by the screen with the band's title alone. */
type SheetTitleSource =
  | {
      /** The large title at the top of the content, which arrives small in the band. */
      title?: string;
      bandTitle?: never;
      classNames?: SettingsSheetClassNames;
    }
  | {
      title?: never;
      /** The band's title, for a screen that draws its own large title. */
      bandTitle?: string;
      classNames?: never;
    };

type SheetScrolling =
  | (SheetTitleSource & {
      /** The sheet renders the scroll view: the default. */
      scrolls?: undefined;
      /** `base` by default. */
      gap?: SettingsSheetGap;
      /** The block holding a field and what belongs to it, kept whole above the keyboard. */
      keyboardBlock?: RefObject<ViewInstance | null>;
    })
  | {
      /** The content is itself the scroll view, with `settingsContentClasses` and its large title. */
      scrolls: "child";
      title?: never;
      /** The band's title, for the large title the content draws. */
      bandTitle?: string;
      classNames?: never;
      gap?: never;
      keyboardBlock?: never;
    };

/** What the band holds: the ×, or on a pushed screen that asks for it an action in its place. */
type SheetControls =
  | {
      /** VoiceOver's label of the ×, such as the app's "Close". */
      closeLabel: string;
      /** The ×, such as the app's `router.dismissTo("/")`. */
      onClose: () => void;
      /**
       * VoiceOver's label of the back chevron, which shows no text, such as "Back, Settings"; a
       * sheet without one draws no chevron. It goes back through `UiProvider`'s `router`.
       */
      backLabel?: string;
      end?: never;
    }
  | {
      /** An action at the end of the band in place of the ×, such as "+" on a list. */
      end: ReactNode;
      /** Required: with no ×, the back chevron is the way out. */
      backLabel: string;
      closeLabel?: never;
      onClose?: never;
    };

export type SettingsSheetProps = SheetScrolling &
  SheetControls & {
    /** How the band ends; `UiProvider`'s `headerEdge` when absent. */
    headerEdge?: HeaderEdge;
    children: ReactNode;
  };

export type SettingsTitleProps = {
  title: string;
  /** Merged over the title's own classes. */
  className?: string | undefined;
};

/** The large title a screen of a `SettingsSheet` opens with. */
export function SettingsTitle({ title, className }: SettingsTitleProps): ReactNode {
  const { largeTitle } = useLargeTitle();

  return (
    <Text
      {...largeTitle}
      accessibilityRole="header"
      maxFontSizeMultiplier={40 / 34}
      className={
        cn(
          "px-2 text-[34px] leading-[39px] font-bold tracking-[-0.68px] text-foreground",
          className,
        ) || ""
      }>
      {title}
    </Text>
  );
}

/**
 * A screen of a page sheet such as Settings: the glass ×, on a push the glass ‹ too, and the title
 * in the band, which fades in as the content scrolls under it. A push may draw `end` for the ×. A `scrolls: "child"` content
 * reads `useScreenScroll()` for its own scroll view.
 */
export function SettingsSheet({
  title,
  bandTitle,
  classNames,
  backLabel,
  closeLabel,
  onClose,
  end,
  scrolls,
  gap = "base",
  keyboardBlock,
  headerEdge,
  children,
}: SettingsSheetProps): ReactNode {
  const { router } = useUi("SettingsSheet");
  const { band, largeTitle, onParentLayout } = useSheetTitle();
  const titleContext = useMemo(
    () => ({ largeTitle, onParentLayout }),
    [largeTitle, onParentLayout],
  );
  const bandsTitle = title ?? bandTitle;

  const start =
    backLabel === undefined ? undefined : (
      <IconButton
        icon="chevron.left"
        accessibilityLabel={backLabel}
        onPress={() => {
          router.back();
        }}
      />
    );

  const header = (
    <SheetBand
      {...band}
      {...(bandsTitle === undefined ? {} : { title: bandsTitle })}
      {...(headerEdge === undefined ? {} : { headerEdge })}
      start={start}
      {...(closeLabel === undefined ? { canClose: false, end } : { closeLabel, onClose })}
    />
  );

  return (
    <LargeTitleProvider value={titleContext}>
      {scrolls === "child" ? (
        <ScreenLayout
          padding="sheet"
          scrolls="child"
          headerMode="floating"
          className="bg-overlay"
          header={header}>
          {children}
        </ScreenLayout>
      ) : (
        <ScreenLayout
          padding="sheet"
          headerMode="floating"
          className="bg-overlay"
          header={header}
          {...(keyboardBlock === undefined ? {} : { keyboardBlock })}
          contentContainerClassName={CONTENT[gap]}>
          {title === undefined ? null : (
            <SettingsTitle title={title} className={classNames?.title} />
          )}
          {children}
        </ScreenLayout>
      )}
    </LargeTitleProvider>
  );
}
