# @byarcadia-app/ui

The layer byArcadia's iOS apps build on [HeroUI Native](https://heroui.com/docs/native). The app
passes its `Haptics`, its Expo modules, `router`, `HeaderShownContext` and alert labels, and gets screens, buttons,
alerts and settings that read them. It colours through theme tokens and runs on iOS alone.

## Install

```bash
pnpm add @byarcadia-app/ui zod
pnpm expo install expo-glass-effect expo-haptics expo-symbols react-native-keyboard-controller
```

An app with a `ScrollHeader` also installs `expo-blur`, and an app that calls `appVersion`
installs `expo-application`:

```bash
pnpm expo install expo-blur expo-application
```

## Peers

| peer dependency                    | version |
| ---------------------------------- | ------- |
| `heroui-native`                    | ^1.0.0  |
| `react`                            | ^19.0.0 |
| `react-native`                     | >= 0.88 |
| `react-native-gesture-handler`     | ^3.0.0  |
| `react-native-keyboard-controller` | ^1.21.0 |
| `react-native-reanimated`          | ^4.0.0  |
| `react-native-safe-area-context`   | ^5.0.0  |
| `react-native-worklets`            | >=0.5.0 |
| `uniwind`                          | ^1.0.0  |
| `zod`                              | ^4.0.0  |

Reanimated 4 brings `react-native-worklets`, HeroUI Native the gesture handler.

## Setup

Install HeroUI Native and Uniwind as
[HeroUI's guide](https://heroui.com/docs/native/getting-started/quick-start) says, Reanimated as its
[guide](https://docs.swmansion.com/react-native-reanimated/docs/fundamentals/getting-started) says,
then the packages of Install. The Package never imports `expo-glass-effect`,
`expo-haptics`, `expo-symbols` or `expo-blur`
([ADR 0007](https://github.com/byarcadia-app/foundation/blob/main/docs/adr/0007-the-consumer-app-owns-every-vendor-sdk.md)).
`react-native-keyboard-controller` is native: rebuild the development build.

Import the stylesheet beside HeroUI's, so Uniwind compiles the classes the Package uses:

```css
/* src/global.css */
@import "tailwindcss";
@import "uniwind";

@import "heroui-native/styles";
@import "@byarcadia-app/ui/styles";
```

Build the app's `Haptics` with `createHaptics`, and render `UiProviders` once in the root layout,
in place of the gesture root, `ReduceMotionBridge`, `KeyboardProvider` and `HeroUINativeProvider`:

```tsx
// src/providers/ui-providers.tsx
import { UiProviders as Providers } from "@byarcadia-app/ui";
import * as Blur from "expo-blur";
import * as GlassEffect from "expo-glass-effect";
import { router } from "expo-router";
import { HeaderShownContext } from "expo-router/react-navigation";
import * as Symbols from "expo-symbols";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { captureException } from "@/infra/error-reporting";
import { haptics } from "@/infra/haptics";

export function UiProviders({ children }: { children: ReactNode }) {
  const { t } = useTranslation();

  return (
    <Providers
      haptics={haptics}
      glassEffect={GlassEffect}
      symbols={Symbols}
      blur={Blur}
      router={router}
      headerShownContext={HeaderShownContext}
      labels={{ done: t("common.done"), cancel: t("common.cancel"), confirm: t("common.confirm") }}
      onError={captureException}>
      {children}
    </Providers>
  );
}
```

## Exports

<!-- oxfmt-ignore -->
| export | what it does | docs |
| --- | --- | --- |
| `UiProviders` | Nests the root's providers. | [root] |
| `UiProvider` | Hands the app's modules in. | [root] |
| `ScreenLayout` | Frames a screen. | [layout] |
| `useScreenOptions` | Colours the Stack's screens. | [layout] |
| `useBarOptions`, `useSearchBarOptions`, `barMaterial`, `useFormSheetOptions` | Set bar and sheet options. | [opts] |
| `screenContentClasses` | Holds screen content classes. | [layout] |
| `useScreenScroll` | Feeds scroll to the header. | [layout] |
| `useKeyboardSqueeze` | Tells the keyboard squeeze. | [layout] |
| `ScrollHeader` | Blurs a header over content. | [layout] |
| `EdgeFade` | Fades a scroll edge out. | [layout] |
| `IconButton` | Draws a glass icon button. | [btn] |
| `CapsuleButton` | Draws a glass word button. | [btn] |
| `GlassChromeDisc` | Draws the bare glass disc. | [btn] |
| `useLiquidGlass` | Tells whether glass renders. | [btn] |
| `IconSymbol` | Draws an SF Symbol. | [btn] |
| `Button` | Adds a haptic to a button. | [btn] |
| `BackHeader` | Draws a screen's back row. | [btn] |
| `goBackOrHome` | Goes back, or home. | [btn] |
| `useGoBackOrHome` | Binds goBackOrHome to the router. | [btn] |
| `useAlerts` | Gives alerts with the labels. | [alert] |
| `showNotice` | Shows a native notice. | [alert] |
| `showDestructiveConfirm` | Confirms a destructive act. | [alert] |
| `useGuardedWrite` | Allows one write in flight. | [alert] |
| `UndoToast` | Offers to undo a removal. | [alert] |
| `UNDO_MS` | Sets the undo toast's time. | [alert] |
| `FirstRunGate` | Routes a first run. | [alert] |
| `createRedirectSystemPath` | Guards deep links. | [alert] |
| `SettingsSection` | Draws a card of settings rows. | [set] |
| `SettingsRow` | Draws one settings row. | [set] |
| `SwitchRow` | Draws a row with a switch. | [set] |
| `SettingsSheet` | Frames a page sheet screen. | [set] |
| `SettingsTitle` | Draws the sheet's large title. | [set] |
| `settingsContentClasses` | Holds sheet content classes. | [set] |
| `SheetBand` | Draws the header band of a sheet. | [set] |
| `useSheetTitle` | Fades a title into the band. | [set] |
| `useLargeTitle` | Gives a large title's props. | [set] |
| `HelpSection` | Draws Rate, Share and Contact rows. | [set] |
| `AppFooter` | Draws the version and maker lines. | [set] |
| `UsageSwitch` | Switches anonymous usage sharing. | [set] |
| `reviewUrl` | Builds the App Store review link. | [set] |
| `storeUrl` | Builds the App Store page link. | [set] |
| `supportMailUrl` | Builds the support mail link. | [set] |
| `openMail` | Opens a mail, or says it cannot. | [set] |
| `openOutside` | Opens a page outside the app. | [set] |
| `appVersion` | Reads the app's version. | [set] |
| `CrashScreen` | Stands in for a crashed app. | [set] |
| `createAcknowledgements` | Holds the app's licence list. | [ack] |
| `acknowledgementsSchema` | Parses the licence list. | [ack] |
| `AcknowledgementsScreen` | Lists the licences. | [ack] |
| `LicenceScreen` | Shows one licence's text. | [ack] |
| `FeaturedAcknowledgementsScreen` | Lists the featured works. | [ack] |
| `AcknowledgementsContent` | Lists the licences with no sheet. | [ack] |
| `LicenceContent` | Shows a licence with no sheet. | [ack] |
| `FeaturedAcknowledgementsContent` | Lists featured works with no sheet. | [ack] |
| `SwipePager` | Swipes through pages. | [pager] |
| `PagerDots` | Dots under a pager. | [pager] |
| `createHaptics` | Plays haptics behind the app's switch. | [hap] |
| `createColorScheme` | Stores and paints the colour scheme. | [color] |
| `COLOR_SCHEMES` | Lists the choices of a scheme. | [color] |
| `usePaletteColor` | Reads a theme colour for a native prop. | [color] |
| `usePaletteColors` | Reads a list of theme colours. | [color] |
| `useReduceMotion` | Reads Reduce Motion, live. | [a11y] |
| `useReduceTransparency` | Reads Reduce Transparency, live. | [a11y] |
| `ReduceMotionBridge` | Keeps Reanimated's setting live. | [a11y] |
| `useIsAx` | Tells an accessibility text size. | [type] |
| `useStacked` | Tells when a row's values stack. | [type] |
| `springConfig` | Gives Reanimated a spring. | [type] |
| `springStep` | Steps a spring by hand. | [type] |
| `isAtRest` | Tells whether a spring settled. | [type] |

[root]: skills/byarcadia-app-ui/references/providers.md
[layout]: skills/byarcadia-app-ui/references/screen-layout.md
[opts]: skills/byarcadia-app-ui/references/native-options.md
[btn]: skills/byarcadia-app-ui/references/buttons-and-icons.md
[alert]: skills/byarcadia-app-ui/references/alerts-and-writes.md
[set]: skills/byarcadia-app-ui/references/settings.md
[ack]: skills/byarcadia-app-ui/references/acknowledgements.md
[hap]: skills/byarcadia-app-ui/references/haptics.md
[color]: skills/byarcadia-app-ui/references/color-scheme.md
[a11y]: skills/byarcadia-app-ui/references/accessibility.md
[type]: skills/byarcadia-app-ui/references/dynamic-type-and-springs.md
[pager]: skills/byarcadia-app-ui/references/swipe-pager.md
[testing]: skills/byarcadia-app-ui/references/testing.md

## Errors

Every `onError` takes `(cause, { operation })`, as `error-reporting`'s `captureException` does.
`operation` is a `UiOperation`, a tag `ui.<unit>.<event>`: include that type whole in the app's
`Operation` union.

| `operation`                          | when                                | without `onError` |
| ------------------------------------ | ----------------------------------- | ----------------- |
| `ui.haptics.*`                       | expo-haptics rejects a haptic       | dropped           |
| `ui.reduceMotion.read`               | iOS rejects the read                | dropped           |
| `ui.reduceTransparency.read`         | iOS rejects the read                | dropped           |
| `ui.scrollHeader.titleArrivedChange` | `onTitleArrivedChange` throws       | rethrown          |
| `ui.openOutside.open`                | iOS cannot open a page or Rate      | dropped           |
| `ui.openMail.unavailable`            | `onUnavailable` throws              | rethrown          |
| `ui.helpSection.share`               | the share sheet rejects             | dropped           |
| `ui.usageSwitch.turnOn`              | `onTurnOn` rejects                  | rethrown          |
| `ui.usageSwitch.turnOff`             | `onTurnOff` rejects                 | rethrown          |
| `ui.swipePager.pageChange`           | `onPageChange` throws               | rethrown          |
| `ui.undoToast.undo`                  | `onUndo` throws                     | rethrown          |
| `ui.acknowledgements.load`           | `load` fails or the list is invalid | rethrown          |

The person sees only a failed `useGuardedWrite`, as a notice, and `onError` gets the operation the
app passed the hook. Report every tag. A haptic goes to the `onError` of `createHaptics`; `createAcknowledgements`, `openMail` and `openOutside` each take
their own; every other tag goes to `UiProvider`'s. A "rethrown" throw, and a throw of any
`onError`, is raised on a later task, which ends a release build, so pass `onError` in production.

Outside `UiProvider`, a component or hook throws a setup error, as do a
misplaced `ScrollHeader` or `useScreenScroll`, a `ScrollHeader` with no `blur`, and a bad
`titleArrivalOffset`.

## Testing

The Package ships no `./testing` entry: a test passes fakes of the app's modules through
`UiProvider` and swaps the native peers. [Testing][testing] lists what a stand-in holds.

## Agent skill

The tarball ships `skills/byarcadia-app-ui/` for the Consumer App's coding agent. Link it once:

```bash
pnpm dlx skills@1.10.0 sync -a claude-code -y
```

## Source

- Grateful Me at `2776e746`: `icon-button.tsx`, `icon-symbol.tsx`, `button.tsx`, `back-header.tsx`,
  `screen-layout/`, `navigation.ts`, `use-guarded-write.ts`, `alerts.ts`, `index.tsx`,
  `+native-intent.tsx`, `system-path.ts` and the rules in `docs/agents/`.
- Grateful Me at `7093192f`: `haptics.ts`, `color-scheme.ts`, `use-color-scheme.ts`,
  `use-reduce-motion.ts`, `use-reduce-transparency.ts` and `app-provider.tsx`; at `a97c2ec6`:
  `post-scroll-header.tsx`.
- Daylight Arc at `c8cac39b`: `settings-section.tsx`, `settings-sheet.tsx`, `sheet-band.tsx`,
  `help-rows.ts`, `links.ts`, `open-outside.ts`, `app-version.ts`, `usage-row.tsx`,
  `crash-screen.tsx`, `database-error.tsx`, `use-is-ax.ts`, `use-stacked.ts` and `spring.ts`; at
  `95db3ec`: `acknowledgements*.ts(x)`, `all-licences-screen.tsx`, `licence-screen.tsx`,
  `featured.ts` and `licence-text.ts`; at `44d2912`: `pager.tsx` and `pager-rules.ts`;
  `arc-colors.ts`.
- Cardpost: `undo-toast.tsx`, `use-palette-color.ts`, `ui-providers.tsx`, `help-section.tsx`,
  `app-footer.tsx`, `usage-section.tsx`, and `licence-text.ts` at `60e5396`.
- New to Foundation: `CapsuleButton`, the `sheet` shape, `useScreenScroll`, `scrollRef`,
  `pressFeedback`, `titleAccessibilityLabel` and `onTitleArrivedChange`.

## License

MIT
