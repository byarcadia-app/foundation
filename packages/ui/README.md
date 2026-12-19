# @byarcadia-app/ui

The layer byArcadia's iOS apps build on [HeroUI Native](https://heroui.com/docs/native): screen
frame and keyboard, Liquid Glass buttons, SF Symbols, alerts and guarded writes, first run,
settings and Acknowledgements screens, haptics, colour scheme and accessibility. The app passes its
`Haptics`, `expo-glass-effect`, `expo-symbols`, `router`, alert labels and, optionally,
`expo-blur` and `onError`, and gets components that read them. The Package colours only through the
theme's tokens and runs on iOS alone.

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

Reanimated 4 lists `react-native-worklets` as its own peer, so an app on Reanimated 4 already
installs it, and HeroUI Native lists `react-native-gesture-handler`, so an app on HeroUI already
installs that one.

## Setup

Install HeroUI Native and Uniwind as
[HeroUI's guide](https://heroui.com/docs/native/getting-started/quick-start) says, Reanimated as its
[guide](https://docs.swmansion.com/react-native-reanimated/docs/fundamentals/getting-started) says,
then the packages of Install. The app owns every SDK: the Package never imports `expo-glass-effect`,
`expo-haptics`, `expo-symbols` or `expo-blur`
([ADR 0007](https://github.com/byarcadia-app/foundation/blob/main/docs/adr/0007-the-consumer-app-owns-every-vendor-sdk.md)).
`react-native-keyboard-controller` is a native module: run a prebuild and a new development build.

Import the stylesheet beside HeroUI's, so Uniwind compiles the classes the Package uses:

```css
/* src/global.css */
@import "tailwindcss";
@import "uniwind";

@import "heroui-native/styles";
@import "@byarcadia-app/ui/styles";
```

Build the app's `Haptics` with `createHaptics`, and render `UiProviders` once, in the root layout,
in place of the gesture root, `ReduceMotionBridge`, `KeyboardProvider` and `HeroUINativeProvider`:

```tsx
// src/providers/ui-providers.tsx
import { UiProviders as Providers } from "@byarcadia-app/ui";
import * as Blur from "expo-blur";
import * as GlassEffect from "expo-glass-effect";
import { router } from "expo-router";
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
      labels={{ done: t("common.done"), cancel: t("common.cancel"), confirm: t("common.confirm") }}
      onError={captureException}>
      {children}
    </Providers>
  );
}
```

`onError` takes what `error-reporting`'s `captureException` takes, once the app's `Operation` union
includes `UiOperation` ([Errors](#errors)). `labels` are the app's words for the alert buttons, and
`blur` is for `ScrollHeader` alone.

## Exports

Each Topic file covers one task.

| export                                        | what it does                       | docs        |
| --------------------------------------------- | ---------------------------------- | ----------- |
| `UiProviders`, `UiProvider`                   | The providers of the root layout.  | [providers] |
| `ScreenLayout`, `screenContentClasses`        | Screen frame, footer, keyboard.    | [layout]    |
| `useScreenScroll`, `useKeyboardSqueeze`       | Scroll and keyboard hooks.         | [layout]    |
| `ScrollHeader`                                | A blurred header.                  | [layout]    |
| `IconButton`, `CapsuleButton`                 | An icon or a word on Liquid Glass. | [buttons]   |
| `GlassChromeDisc`, `useLiquidGlass`           | Glass chrome of the app's own.     | [buttons]   |
| `IconSymbol`                                  | An SF Symbol tinted by the theme.  | [buttons]   |
| `Button`                                      | HeroUI's button with a haptic.     | [buttons]   |
| `BackHeader`                                  | A back row.                        | [buttons]   |
| `goBackOrHome`, `useGoBackOrHome`             | A back that leads out.             | [buttons]   |
| `useAlerts`, `showNotice`                     | A native notice.                   | [alerts]    |
| `showDestructiveConfirm`                      | A destructive confirm.             | [alerts]    |
| `useGuardedWrite`                             | One guarded write.                 | [alerts]    |
| `UndoToast`, `UNDO_MS`                        | An undo toast.                     | [alerts]    |
| `FirstRunGate`, `createRedirectSystemPath`    | First run and its deep-link guard. | [alerts]    |
| `SettingsSection`, `SettingsRow`, `SwitchRow` | The cards and rows of settings.    | [settings]  |
| `SettingsSheet`, `SettingsTitle`              | The screen of a page sheet.        | [settings]  |
| `settingsContentClasses`                      | The sheet's content classes.       | [settings]  |
| `SheetBand`, `useSheetTitle`, `useLargeTitle` | The header of another sheet.       | [settings]  |
| `HelpSection`, `AppFooter`, `UsageSwitch`     | Help, footer, usage rows.          | [settings]  |
| `reviewUrl`, `storeUrl`, `appVersion`         | Store links and the app version.   | [settings]  |
| `supportMailUrl`, `openMail`, `openOutside`   | Mail and pages outside the app.    | [settings]  |
| `CrashScreen`                                 | The crash screen.                  | [settings]  |
| `createAcknowledgements`                      | The store of the licence list.     | [ack]       |
| `acknowledgementsSchema`                      | The schema of the licence list.    | [ack]       |
| `AcknowledgementsScreen`, `LicenceScreen`     | The licence list and one text.     | [ack]       |
| `FeaturedAcknowledgementsScreen`              | The works the app is built on.     | [ack]       |
| `AcknowledgementsContent`, `LicenceContent`   | Those two with no sheet.           | [ack]       |
| `FeaturedAcknowledgementsContent`             | The works with no sheet.           | [ack]       |
| `SwipePager`                                  | Pages a person swipes through.     | [pager]     |
| `createHaptics`                               | Haptics behind the app's switch.   | [haptics]   |
| `createColorScheme`, `COLOR_SCHEMES`          | The stored colour scheme.          | [color]     |
| `usePaletteColor`, `usePaletteColors`         | A colour for a native prop.        | [color]     |
| `useReduceMotion`, `useReduceTransparency`    | The live accessibility settings.   | [a11y]      |
| `ReduceMotionBridge`                          | Live Reanimated setting.           | [a11y]      |
| `useIsAx`, `useStacked`                       | Large text layout.                 | [type]      |
| `springConfig`, `springStep`, `isAtRest`      | Springs that follow a gesture.     | [type]      |

[providers]: skills/byarcadia-app-ui/references/providers.md
[layout]: skills/byarcadia-app-ui/references/screen-layout.md
[buttons]: skills/byarcadia-app-ui/references/buttons-and-icons.md
[alerts]: skills/byarcadia-app-ui/references/alerts-and-writes.md
[settings]: skills/byarcadia-app-ui/references/settings.md
[ack]: skills/byarcadia-app-ui/references/acknowledgements.md
[haptics]: skills/byarcadia-app-ui/references/haptics.md
[color]: skills/byarcadia-app-ui/references/color-scheme.md
[a11y]: skills/byarcadia-app-ui/references/accessibility.md
[type]: skills/byarcadia-app-ui/references/dynamic-type-and-springs.md
[pager]: skills/byarcadia-app-ui/references/swipe-pager.md
[testing]: skills/byarcadia-app-ui/references/testing.md

## Errors

Every `onError` takes `(cause, { operation })`, and `operation` is a `UiOperation`: a tag
`ui.<unit>.<event>`. Include `UiOperation` whole in the app's `Operation` union, so a new tag
reaches its type check:

```ts
// src/infra/error-reporting/operation.ts
import type { UiOperation } from "@byarcadia-app/ui";

export type Operation = "database.migrate" | "person.create" | UiOperation;
```

| `operation`                          | when                                | without `onError` |
| ------------------------------------ | ----------------------------------- | ----------------- |
| `ui.haptics.*`                       | expo-haptics rejects a haptic       | dropped           |
| `ui.reduceMotion.read`               | iOS rejects the read                | dropped           |
| `ui.reduceTransparency.read`         | iOS rejects the read                | dropped           |
| `ui.scrollHeader.titleArrivedChange` | `onTitleArrivedChange` throws       | rethrown          |
| `ui.openOutside.open`                | iOS cannot open the page            | dropped           |
| `ui.openMail.unavailable`            | `onUnavailable` throws              | rethrown          |
| `ui.helpSection.share`               | the share sheet rejects             | dropped           |
| `ui.usageSwitch.turnOn`              | `onTurnOn` rejects                  | rethrown          |
| `ui.usageSwitch.turnOff`             | `onTurnOff` rejects                 | rethrown          |
| `ui.undoToast.undo`                  | `onUndo` throws                     | rethrown          |
| `ui.acknowledgements.load`           | `load` fails or the list is invalid | rethrown          |

The person sees only a failed `useGuardedWrite`, as a notice, and `onError` gets the operation the
app passed the hook. Report every tag. A haptic goes to
the `onError` of `createHaptics`; `createAcknowledgements`, `openMail` and `openOutside` each take
their own; every other tag goes to `UiProvider`'s. A "rethrown" throw, and a throw of any
`onError`, is raised on a later task, which ends a release build, so pass `onError` in production.

A component or hook that needs `UiProvider` and renders outside it throws a setup error for the
developer; so do a misplaced `ScrollHeader` or `useScreenScroll`, and a bad `titleArrivalOffset`.

## Testing

The Package ships no `./testing` entry: a test passes fakes of the app's modules through
`UiProvider` and swaps the native peers. [Testing][testing] lists what a stand-in holds.

## Agent skill

The Package ships its Package skill for the Consumer App's coding agent, `skills/byarcadia-app-ui/`,
beside `CHANGELOG.md`. It holds the Topic files, the setup and the migration between versions, for the version installed.
Link it into the app's `.agents/skills/` and `.claude/skills/` once:

```bash
pnpm dlx skills@1.10.0 sync -a claude-code -y
```

The link into `node_modules` follows each install.

## Source

Grateful Me at `2776e746`: the buttons, `screen-layout/`, `back-header.tsx`, `navigation.ts`, the
guarded write, alerts and first-run gate, and the rules in `docs/agents/`; at `7093192f`: haptics,
colour scheme and accessibility; at `a97c2ec6`: `post-scroll-header.tsx`. Daylight Arc at
`c8cac39b`: the settings rows and sheet, help links, `CrashScreen`, `use-is-ax.ts`,
`use-stacked.ts` and `spring.ts`; at `95db3ec`: the Acknowledgements screens, with Cardpost's
`licence-text.ts` at `60e5396`; at `44d2912`: `onboarding/pager.tsx`. Cardpost: `undo-toast.tsx`,
`use-palette-color.ts`, `ui-providers.tsx`, `help-section.tsx`, `app-footer.tsx` and
`usage-section.tsx`. `CapsuleButton` is new to Foundation.

## License

MIT
