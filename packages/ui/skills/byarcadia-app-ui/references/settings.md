# Settings, help links and the crash screen

Part of the `byarcadia-app-ui` skill. Read it to add a settings screen, a row or a switch row, the help card, the usage switch or the footer, a screen of a page sheet such as Settings, a rate, share or contact-support row, or a screen that stands in place of the app after a crash.

## Contents

- [Settings](#settings)
- [Help links](#help-links)
- [CrashScreen](#crashscreen)

## Settings

`SettingsSection`, `SettingsRow` and `SwitchRow` draw the rows of a settings screen as cards of
HeroUI's `ListGroup`. The screen that composes them, such as Settings or About, stays in the app,
with its copy and its addresses: each row takes its words through props.

```tsx
// src/modules/settings/settings-screen.tsx
<SettingsSection title={t("settings.reminders")} note={t("settings.remindersNote")}>
  <SettingsRow
    key="time"
    title={t("settings.row.time")}
    value={t("settings.morningAndEvening")}
    isStacked={isStacked}
    suffix="push"
    onPress={() => router.navigate("/settings/reminders")}
  />
  <SwitchRow
    key="haptics"
    label={t("settings.row.haptics")}
    hint={t("settings.row.hapticsHint")}
    icon="sparkle"
    value={isHapticsOn}
    onToggle={setHapticsOn}
  />
</SettingsSection>
```

`SettingsSection` takes an optional `title`, drawn over the card in capitals as a header, and an
optional `note` under it. A hairline separates two rows, and a `null` row drops out with its
hairline, so a row the app hides leaves no gap. Its `classNames` take `card` and `separator`, the
hairline, each [merged over ui's own](#classnames).

| `SettingsRow` prop   | default     | what it does                                                                    |
| -------------------- | ----------- | ------------------------------------------------------------------------------- |
| `title`              | required    | the row's words                                                                 |
| `variant`            | `"default"` | `link` draws the title in HeroUI's `link` colour, for an action such as Restore |
| `subtitle`           | none        | a line under the title                                                          |
| `value`, `isStacked` | none        | the value at the end of the row, or under the title when `isStacked`            |
| `icon`               | none        | an SF Symbol at the head of the row, in `accent`                                |
| `suffix`             | `"none"`    | `push`, HeroUI's chevron, for a screen of the app; `out`, a ↗, for one outside  |
| `control`            | none        | a control at the end, such as a switch, in place of the suffix                  |
| `onPress`            | none        | the tap                                                                         |
| `isDisabled`         | `false`     | mutes the title, takes no press and reads as dimmed                             |
| `accessibilityRole`  | see below   | `link` for a row that leaves the app, `switch` for one that toggles, or `text`  |
| `classNames`         | none        | `row`, `title` and `subtitle`, each [merged over ui's own](#classnames)         |
| `testID`             | none        | the [automation id](buttons-and-icons.md#test-ids), on the pressable of the row |

A row that acts in place, such as "Restore purchase", takes `variant="link"` and no suffix: an
action, not a place to go. Its title reads `text-link`, HeroUI's `--link` token, which the app's
theme sets in `global.css` beside `--accent`. A palette whose accent fill is too dark for text on
its ground sets a lighter `--link` in dark; a theme that sets none draws the title in `foreground`.

```tsx
<SettingsRow key="restore" title={t("settings.row.restore")} variant="link" onPress={restore} />
```

VoiceOver names a row by its `title`, `subtitle` and `value`, never by the symbols it draws, so
`accessibilityHint` says what a mark means. A row whose `control` shows words of its own passes them
in `accessibilityLabel`, which takes the place of that name.

A row's `accessibilityRole` is `button` when it has an `onPress` or a `control`. A row with neither
only states a value, such as "Last copy, Dec 12", and VoiceOver reads it as text. A role the app
names wins over both: a row whose `control` is only drawn, such as a placeholder bar while a value
loads, takes no press, so it passes `text`.

```tsx
<SettingsRow
  key="last"
  title={t("settings.row.lastCopy")}
  control={<PlaceholderBar />}
  accessibilityRole="text"
  accessibilityLabel={t("settings.row.lastCopyLoading")}
/>
```

`isDisabled` is for an action the person cannot take for now, such as "Copy now" while a copy runs.
The row keeps its `button` role, takes no press, and VoiceOver reads it as dimmed. Its title is
`muted`, under `classNames.title`, so a colour set there holds while disabled. A `control` stays the
app's to disable.

```tsx
<SettingsRow key="copy" title={t("settings.row.copyNow")} isDisabled={isCopying} onPress={copy} />
<SettingsRow key="last" title={t("settings.row.lastCopy")} value={lastCopy} isStacked={isStacked} />
```

`accessibilityLabel`, `accessibilityState` and `accessibilityHint` pass to the row. A row with a
`value` takes `isStacked` too: at an accessibility text size the value wraps under the title, and
the screen says when.

`SwitchRow`, `LanguageRow` and `UsageSwitch` take `testID` too, and `HelpSection` takes `testIDs`. A row's label carries its value, such
as "Calibration, 0.0 dB", so a replay that finds the row by its id holds as the value or the
language changes.

`SwitchRow` is a row that is itself the switch, as iOS Settings draws one. A tap anywhere on it, or
on the switch, calls `onToggle` with the value the person asks for, then plays the provider's
`selection` haptic, so a haptics switch turned on is felt. VoiceOver reads one switch, named by
`label`, with `hint` after its state; HeroUI's `Switch` is its picture and hides from VoiceOver.
The row shows what `value` holds, so an `onToggle` that asks first, such as for Face ID, leaves the
switch where it was until it writes.

Its `classNames` take `row`, `title`, `switch` and `thumb`, each [merged over ui's own](#classnames),
and the entry exports their type, `SwitchRowClassNames`. `switch` is the root of HeroUI's `Switch`,
which is 48 × 24 pt, and `thumb` is its thumb, which is 28 × 20 pt and travels by the width it is
given. A switch at the iOS size, 51 × 31 pt, takes both.

```tsx
<SwitchRow
  key="wifi"
  label={t("settings.row.wifiOnly")}
  classNames={{ row: "min-h-[50px]", switch: "h-[31px] w-[51px]", thumb: "h-[27px] w-[27px]" }}
  value={isWifiOnly}
  onToggle={setWifiOnly}
/>
```

`offColors` and `onColors` set the colours of the switch while it is off and while it is on,
`track`, `thumb` or both, which no class reaches: HeroUI animates them. Each is a palette token of
the app's theme, as [`usePaletteColor`](color-scheme.md) takes it, so it follows light and dark; the
entry exports the types, `SwitchOffColors` and `SwitchOnColors`. A part with no token, or with one
the theme does not set, keeps HeroUI's colour:

| part  | off         | on                    |
| ----- | ----------- | --------------------- |
| track | `--default` | `--accent`            |
| thumb | white       | `--accent-foreground` |

The timing of the change and Reduce Motion stay HeroUI's. Under HeroUI's `glass` theme, its frosted
layer lies over the off track, its colour included.

```tsx
<SwitchRow
  key="wifi"
  label={t("settings.row.wifiOnly")}
  offColors={{ track: "--color-surface-tertiary" }}
  onColors={{ track: "--color-foreground", thumb: "--color-background" }}
  value={isWifiOnly}
  onToggle={setWifiOnly}
/>
```

### HelpSection, AppFooter and UsageSwitch

Three parts every Settings screen of the apps draws alike. Each takes the app's words, addresses
and values through props; the Package holds no copy, no env and no storage key. The screen that
composes them stays in the app.

```tsx
// src/modules/settings/settings-screen.tsx
import * as Application from "expo-application";

<HelpSection
  supportAddress={SUPPORT_EMAIL}
  appStoreId={env.appStoreId}
  application={Application}
  labels={{
    rate: t("settings.help.rate"),
    share: t("settings.help.share"),
    shareMessage: t("settings.help.shareMessage"),
    contact: t("settings.help.contact"),
    opensOutside: t("settings.opensOutside"),
    mailSubject: t("settings.help.subject"),
    mailBody: (version) => t("settings.help.body", { version }),
    noMail: t("settings.help.noMail"),
  }}
/>
<SettingsSection note={t("settings.usage.note")}>
  <UsageSwitch
    key="usage"
    label={t("settings.usage.title")}
    value={isAnalyticsEnabled}
    onTurnOn={turnAnalyticsOn}
    onTurnOff={turnAnalyticsOff}
  />
</SettingsSection>
<AppFooter
  application={Application}
  versionLabel={(version) => t("settings.footer.version", version)}
  maker={t("settings.footer.byArcadia")}
/>
```

`HelpSection` is a card of three rows: Rate, which opens the App Store's review page; Share, which
opens the share sheet with `shareMessage` and the App Store page; and Contact support, a mail to
`supportAddress` whose body names the version and the build. Rate and Share are not shown without
an `appStoreId`. Rate and Contact support are links that leave the app, with the ↗ and
`opensOutside` as VoiceOver's hint. With no mail account, Contact support shows a notice titled
`noMail` with the address, through `useAlerts`, its button `noMailDismiss` or `UiProvider`'s `done`.

Its `classNames` take `row` and `title`, which reach all three rows, and `card` and `separator`, the
card and its hairlines, each [merged over ui's own](#classnames), and the entry exports their type,
`HelpSectionClassNames`. `classNames={{ row: "min-h-[50px]", separator: "mx-4" }}` gives the card
rows 50 pt high at least and hairlines inset by 16 pt.

| `HelpSection` prop | what it does                                                                           |
| ------------------ | -------------------------------------------------------------------------------------- |
| `supportAddress`   | the address Contact support writes to                                                  |
| `appStoreId`       | the app's App Store id; Rate and Share are not shown without it                        |
| `application`      | the app's `expo-application` module, for the version and build in the mail             |
| `labels`           | the rows' words, `shareMessage`, `opensOutside`, the mail's subject and body, `noMail` |
| `classNames`       | `row`, `title`, `card` and `separator`; none by default                                |
| `testIDs`          | `rate`, `share` and `contact`, the automation id of each row; none by default          |

`UsageSwitch` is the "Share anonymous usage" switch, a bare row the app puts in a
`SettingsSection` of its own, with the section's `note` if it has one. It shows `value`, the stored
value, and calls `onTurnOn` or `onTurnOff`. The app's two calls write the stored value before their
first await, so the switch flips at once, and a flush that fails offline leaves it off. A rejection
of either goes to `UiProvider`'s `onError`. It takes an optional `hint`, `offColors` and `onColors`,
as `SwitchRow` does.

`AppFooter` is the two lines Settings and About end with: `versionLabel`, given the installed
version and build, such as "Cardpost 1.4 (37)", and `maker`. It reads no provider.

### LanguageRow

The "App language" row, which opens the app's page in iPhone Settings, where a person picks the
app's language. It sits in a `SettingsSection` of the app's own, with the section's `note` if it has
one. The app passes the words and the layout:

```tsx
<SettingsSection note={t("settings.note.app")}>
  <LanguageRow
    key="language"
    title={t("settings.row.language")}
    value={language}
    isStacked={isStacked}
    labels={{ opensOutside: t("settings.opensOutside") }}
  />
</SettingsSection>
```

The row is a link with the ↗, named "`title`, `value`" for VoiceOver, with `opensOutside` as its
hint. A Settings page iOS cannot open goes to `UiProvider`'s `onError` as `ui.languageRow.open`,
and is dropped without one. It takes `SettingsRow`'s `classNames`, so the app sizes it like its
other settings rows.

### classNames

A part that takes a class merges it over ui's own with HeroUI's `cn`: a class takes the place of
ui's class for the same property, and a part that gets none draws as ui draws it. `cn` reads
Tailwind's own names, so:

- A size goes in brackets, such as `text-[13px]`. `cn` reads a size the app's theme names, such as
  `text-footnote`, as a colour: it drops the part's colour and leaves ui's size in the string.
- A size drops the `leading-*` of ui's own on that part: a size in brackets takes the font's line
  height, and one such as `text-lg` brings its own. To set one, name it too, such as
  `text-[13px] leading-[18px]`.

### SettingsSheet

`SettingsSheet` is a screen of a page sheet such as Settings: a `ScreenLayout` with
`padding="sheet"` under a floating `SheetBand`. The band holds the glass × at the end, or
[an action](#an-action-in-place-of-the-) on a pushed screen that asks for it, and, on a pushed
screen, the glass back chevron at the start; the sheet's title arrives in it as the large
title scrolls under it.

A button that opens a sheet, or a screen in one, calls `router.navigate`, never `router.push`: a
double tap then opens one sheet or screen, not two.

```tsx
// src/modules/settings/reminder-screen.tsx
<SettingsSheet
  title={t("settings.reminders")}
  backLabel={`${t("common.back")}, ${t("settings.title")}`}
  closeLabel={t("common.close")}
  onClose={() => router.dismissTo("/")}
  gap="18">
  <SettingsSection>{rows}</SettingsSection>
</SettingsSheet>
```

| prop            | default  | what it does                                                                                                                       |
| --------------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `closeLabel`    | required | VoiceOver's label of the ×; not with `end`                                                                                         |
| `onClose`       | required | the ×, such as `router.dismissTo("/")`; not with `end`                                                                             |
| `end`           | none     | an action in place of the ×, on a pushed screen; takes `backLabel`, and no `closeLabel` or `onClose`                               |
| `backLabel`     | none     | VoiceOver's label of the back chevron, which goes back through `UiProvider`'s `router`; no chevron without it; required with `end` |
| `title`         | none     | the large title the sheet draws over the content, and the band's title                                                             |
| `bandTitle`     | none     | the band's title alone, for a screen that draws its own large title                                                                |
| `gap`           | `"base"` | the points between the content's children: `"14"`, `"18"`, `"20"` or `"22"`                                                        |
| `classNames`    | none     | `title`, [merged over](#classnames) the large title the sheet draws from `title`                                                   |
| `scrolls`       | none     | `"child"` when the content is itself the scroll view                                                                               |
| `headerEdge`    | none     | how the band ends, [over `UiProvider`'s](providers.md#the-edge-of-the-headers)                                                     |
| `keyboardBlock` | none     | a ref on the block that holds a field, kept whole above the keyboard, as `ScreenLayout`'s; not with `scrolls`                      |

- A screen that draws its own large title, inside `SettingsSheet`, draws `SettingsTitle`, or
  spreads the `largeTitle` props of `useLargeTitle()` on its own. They place the band's title and
  hide the large title from VoiceOver while the band's holds it. A large title inside a wrapper
  puts `onParentLayout` from `useLargeTitle()` on the wrapper, so the wrapper's offset counts.
  `SettingsTitle` takes a `className`, [merged over](#classnames) its own.
- With `scrolls: "child"`, the content is the scroll view: it spreads `useScreenScroll()`, whose
  `className` paints it on the sheet's colour, carries `settingsContentClasses`, the sheet's gutter
  and bottom inset, over the spread, and draws its own large title. It takes no `title` or `gap`.
- A sheet of another kind, such as a picker over the app, builds its header from `SheetBand` and
  `useSheetTitle()`: spread `band` on `SheetBand`, `largeTitle` on the large title, and
  `onParentLayout` on its wrapper. `SheetBand` takes a `start` slot, such as an "Edit" button, and
  `canClose={false}` draws no × and takes no `closeLabel` or `onClose`; an `end` slot then stands in
  its place. It takes `headerEdge` too.

#### An action in place of the ×

A pushed screen whose list a person adds to passes the action as `end`. The × is not drawn, so the
screen passes no `closeLabel` or `onClose`, and `backLabel` is required: the back chevron and a
swipe down are the ways out. An `IconButton` at its default size stands where the × does.

```tsx
<SettingsSheet
  title={t("settings.places")}
  backLabel={`${t("common.back")}, ${t("settings.title")}`}
  end={<IconButton icon="plus" accessibilityLabel={t("places.add")} onPress={addPlace} />}>
  <SettingsSection>{rows}</SettingsSection>
</SettingsSheet>
```

## Help links

The calls behind the rows that speak to the app's maker: rate, share and contact support, which
[`HelpSection`](#helpsection-appfooter-and-usageswitch) draws. A row of the app's own calls them
itself. The app passes its App Store id, its support address and its words; the Package holds none.

```tsx
// src/modules/settings/help-section.tsx
import * as Application from "expo-application";

const contact = () => {
  const url = supportMailUrl({
    address: SUPPORT_EMAIL,
    subject: t("settings.contact.subject"),
    body: (version) => t("settings.contact.body", { version }),
    version: appVersion(Application),
  });
  void openMail(url, {
    onUnavailable: () =>
      showNotice({ title: t("settings.contact.unavailable"), message: SUPPORT_EMAIL }),
    onError: captureException,
  });
};
```

| function                    | what it does                                                                                        |
| --------------------------- | --------------------------------------------------------------------------------------------------- |
| `appVersion(Application)`   | the installed version and build from the app's `expo-application`; `1.0` and `1` on web             |
| `reviewUrl(appStoreId)`     | the App Store page that opens on writing a review                                                   |
| `storeUrl(appStoreId)`      | the App Store page of the app, for a share                                                          |
| `supportMailUrl(mail)`      | a `mailto:` to `address` whose `body` names the version and the build, as `1.4 (37)`                |
| `openMail(url, options)`    | opens the mail, and calls `onUnavailable` when no mail account answers, such as to show the address |
| `openOutside(url, onError)` | opens a page outside the app, such as `reviewUrl`'s or a privacy policy                             |

- The Package never imports `expo-application`: the app passes its module whole, as it does its
  other Expo SDK modules.
- `openMail` resolves in either case. A phone with no mail account is no fault of the app, so the
  failure goes to `onUnavailable`, never to `onError`, and the tap is never silent.
- A share calls React Native's `Share.share` with the app's message and `storeUrl`; the Package
  adds nothing to it.

## CrashScreen

`CrashScreen` stands in place of the app when nothing else can render, such as the root error
boundary or a failed migration. It reads no provider, since none may stand above it: React Native
primitives and the native `SafeAreaView` of `react-native-safe-area-context`, coloured through the
theme's tokens. Its content stays clear of the safe area, centred beside a side inset such as
iPhone Duo's rail, and scrolls at accessibility text sizes. The title grows as an iOS
`title2` does, more slowly than the body, so at those sizes iOS breaks fewer long words in two.

```tsx
// src/infra/error-reporting/error-boundary.tsx
<CrashScreen
  title={i18n.t("crash.title")}
  message={i18n.t("crash.message")}
  retry={{ label: i18n.t("crash.retry"), onPress: retry }}
/>
```

`createErrorBoundary` of `@byarcadia-app/error-reporting` renders it, and reports the error:
`references/crash-screen.md` of that Package's skill shows the whole file.

`retry` is optional: a failed migration's screen takes none, since a second migration in the same
session fails the same way.
