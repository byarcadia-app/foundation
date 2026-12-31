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

<!-- oxfmt-ignore -->
| peer dependency | version |
| --- | --- |
| `heroui-native` | ^1.0.0 |
| `react` | ^19.0.0 |
| `react-native` | >= 0.88 |
| `react-native-gesture-handler` | ^3.0.0 |
| `react-native-keyboard-controller` | ^1.21.0 |
| `react-native-reanimated` | ^4.0.0 |
| `react-native-safe-area-context` | ^5.0.0 |
| `react-native-worklets` | >=0.5.0 |
| `uniwind` | ^1.0.0 |
| `zod` | ^4.0.0 |

Reanimated 4 brings `react-native-worklets`, HeroUI Native the gesture handler.

## Setup

Install HeroUI Native and Uniwind as
[HeroUI's guide](https://heroui.com/docs/native/getting-started/quick-start) says, Reanimated as its
[guide](https://docs.swmansion.com/react-native-reanimated/docs/fundamentals/getting-started) says,
then the packages of Install.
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
in place of the gesture root, `ReduceMotionBridge`, `KeyboardProvider` and `HeroUINativeProvider`.
`references/providers.md` of the Package skill shows the file.

## Exports

<!-- oxfmt-ignore -->
| export | what it does | docs |
| --- | --- | --- |
| `UiProviders`, `UiProvider` | Nest the root's providers, or hand the app's modules in. | [root] |
| `ScreenLayout` | Frames a screen; a sheet clears Duo's column. | [layout] |
| `SheetFrame` | Frames a native sheet, as tall as its content or filled by its child. | [sheet] |
| `useScreenOptions` | Colours the Stack's screens. | [layout] |
| `useBarOptions`, `useSearchBarOptions`, `barMaterial`, `useBarMaterial`, `useFormSheetOptions` | Set bar and sheet options. | [opts] |
| `screenContentClasses` | Holds screen content classes. | [layout] |
| `useScreenScroll` | Feeds scroll to the header. | [layout] |
| `useKeyboardSqueeze` | Tells the keyboard squeeze. | [layout] |
| `ScrollHeader` | Blurs or fades content under a header. | [layout] |
| `EdgeFade` | Fades a scroll edge out. | [layout] |
| `ScreenState`, `QueryScreenState` | Draw a Screen State, or pick one from a query. | [state] |
| `IconButton`, `CapsuleButton`, `GlassChromeDisc` | Draw a glass icon button, word button or bare disc. | [btn] |
| `useLiquidGlass` | Tells whether glass renders. | [btn] |
| `IconSymbol` | Draws an SF Symbol. | [btn] |
| `Button` | Adds a haptic to a button. | [btn] |
| `BackHeader` | Draws a screen's back row. | [btn] |
| `goBackOrHome`, `useGoBackOrHome` | Go back, or home; the hook binds the router. | [btn] |
| `useAlerts`, `showNotice`, `showConfirm`, `showDestructiveConfirm` | Show notices and confirms, plain or destructive. | [alert] |
| `useGuardedWrite` | Allows one write in flight. | [alert] |
| `UndoToast`, `UNDO_MS` | Offer to undo a removal, for a set time. | [alert] |
| `useToastAnchor`, `useToastRoom` | Keep a toast over a pinned button; give room under a toast. | [root] |
| `FirstRunGate` | Routes a first run. | [alert] |
| `createRedirectSystemPath` | Guards deep links. | [alert] |
| `SettingsSection`, `SettingsRow`, `SwitchRow` | Draw a card of rows, a row and a switch row with `offColors` and `onColors`. | [set] |
| `SettingsSheet`, `SettingsTitle`, `settingsContentClasses`, `SheetBand` | Frame a page sheet: screen, large title, content classes and header band. | [set] |
| `useSheetTitle`, `useLargeTitle` | Fade a title into the band; give a large title's props. | [set] |
| `HelpSection` | Draws Rate, Share and Contact rows, with `classNames`. | [set] |
| `AppFooter` | Draws the version and maker lines. | [set] |
| `LanguageRow` | Opens the app's page in Settings. | [set] |
| `UsageSwitch` | Switches anonymous usage sharing. | [set] |
| `reviewUrl`, `storeUrl`, `supportMailUrl` | Build the App Store links and the support mail link. | [set] |
| `openMail`, `openOutside` | Open a mail or an outside page. | [set] |
| `appVersion` | Reads the app's version. | [set] |
| `CrashScreen` | Stands in for a crashed app. | [set] |
| `createAcknowledgements`, `acknowledgementsSchema` | Hold and parse the app's licence list. | [ack] |
| `AcknowledgementsScreen`, `LicenceScreen`, `FeaturedAcknowledgementsScreen` | List the licences, one's text and the featured works. | [ack] |
| `AcknowledgementsContent`, `LicenceContent`, `FeaturedAcknowledgementsContent` | Show the licences, one's text and the featured works with no sheet. | [ack] |
| `SwipePager`, `PagerDots` | Swipe through pages, with dots under them. | [pager] |
| `createHaptics` | Plays haptics behind the app's switch. | [hap] |
| `createColorScheme`, `COLOR_SCHEMES` | Store and paint the colour scheme; list its choices. | [color] |
| `usePaletteColor`, `usePaletteColors` | Read theme colours for a native prop. | [color] |
| `useReduceMotion`, `useReduceTransparency`, `ReduceMotionBridge` | Read Reduce Motion and Transparency live, and keep Reanimated's setting live. | [a11y] |
| `useIsAx`, `useStacked` | Tell an accessibility text size, and when a row's values stack. | [type] |
| `springConfig`, `springStep`, `isAtRest` | Move by a spring. | [type] |
| `EntranceMotion`, `WorkingMotion`, `SuccessMotion` | Move a view that appears, waits or succeeds. | [motion] |

[root]: skills/byarcadia-app-ui/references/providers.md
[layout]: skills/byarcadia-app-ui/references/screen-layout.md
[sheet]: skills/byarcadia-app-ui/references/sheet-frame.md
[opts]: skills/byarcadia-app-ui/references/native-options.md
[state]: skills/byarcadia-app-ui/references/screen-states.md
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
[motion]: skills/byarcadia-app-ui/references/motions.md

## Errors

Every `onError` takes `(cause, { operation })`, as `error-reporting`'s `captureException` does.
`operation` is a `UiOperation`, a tag `ui.<unit>.<event>`: include that type whole in the app's
`Operation` union.

<!-- oxfmt-ignore -->
| `operation` | when | without `onError` |
| --- | --- | --- |
| `ui.haptics.*` | expo-haptics rejects a haptic | dropped |
| `ui.reduce{Motion,Transparency}.read` | iOS rejects the read | dropped |
| `ui.scrollHeader.titleArrivedChange` | `onTitleArrivedChange` throws | rethrown |
| `ui.openOutside.open` | iOS cannot open a page or Rate | dropped |
| `ui.openMail.unavailable` | `onUnavailable` throws | rethrown |
| `ui.helpSection.share` | the share sheet rejects | dropped |
| `ui.languageRow.open` | iOS cannot open Settings | dropped |
| `ui.usageSwitch.turn{On,Off}` | `onTurnOn` or `onTurnOff` rejects | rethrown |
| `ui.swipePager.pageChange` | `onPageChange` throws | rethrown |
| `ui.undoToast.undo` | `onUndo` throws | rethrown |
| `ui.acknowledgements.load` | `load` fails or the list is invalid | rethrown |

The person sees only a failed `useGuardedWrite` as a notice, and `onError` gets the operation the
app passed the hook. A haptic goes to the `onError` of `createHaptics`; `createAcknowledgements`, `openMail` and `openOutside` each take
their own; every other tag goes to `UiProvider`'s. A "rethrown" throw, and a throw of any
`onError`, is raised on a later task, which ends a release build, so pass `onError` in production.

Outside `UiProvider`, a component or hook throws a setup error, as do a
misplaced `ScrollHeader` or `useScreenScroll`, a blurless `ScrollHeader`, and a bad
`titleArrivalOffset`.

## Testing

The Package ships no `./testing` entry: a test passes fakes of the app's modules through `UiProvider`
and swaps the native peers. [Testing][testing] lists what a stand-in holds.

## Agent skill

The tarball ships `skills/byarcadia-app-ui/` for the app's agent. Link it:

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
- New to Foundation: `CapsuleButton`, `SheetFrame`, the `sheet` shape, `useScreenScroll`, `scrollRef`,
  `pressFeedback`, `titleAccessibilityLabel`, `onTitleArrivedChange`, `headerEdge` and motions.

## License

MIT
