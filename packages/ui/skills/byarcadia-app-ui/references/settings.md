# Settings, help links and the crash screen

Part of the `byarcadia-app-ui` skill. Read it to add a settings screen, a row or a switch row, a screen of a page sheet such as Settings, a rate, share or contact-support row, or a screen that stands in place of the app after a crash.

## Contents

- [Settings](#settings)
- [Help links](#help-links)
- [CrashScreen](#crashscreen)

<!-- README.md#settings -->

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
    onPress={() => router.push("/settings/reminders")}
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
hairline, so a row the app hides leaves no gap.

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
| `accessibilityRole`  | `"button"`  | `link` for a row that leaves the app, `switch` for one that toggles             |

A row that acts in place, such as "Restore purchase", takes `variant="link"` and no suffix: an
action, not a place to go. Its title reads `text-link`, HeroUI's `--link` token, which the app's
theme sets in `global.css` beside `--accent`. A palette whose accent fill is too dark for text on
its ground sets a lighter `--link` in dark; a theme that sets none draws the title in `foreground`.

```tsx
<SettingsRow key="restore" title={t("settings.row.restore")} variant="link" onPress={restore} />
```

`accessibilityLabel`, `accessibilityState` and `accessibilityHint` pass to the row. A row with a
`value` takes `isStacked` too: at an accessibility text size the value wraps under the title, and
the screen says when.

`SwitchRow` is a row that is itself the switch, as iOS Settings draws one. A tap anywhere on it, or
on the switch, calls `onToggle` with the value the person asks for, then plays the provider's
`selection` haptic, so a haptics switch turned on is felt. VoiceOver reads one switch, named by
`label`, with `hint` after its state; HeroUI's `Switch` is its picture and hides from VoiceOver.
The row shows what `value` holds, so an `onToggle` that asks first, such as for Face ID, leaves the
switch where it was until it writes.

### SettingsSheet

`SettingsSheet` is a screen of a page sheet such as Settings: a `ScreenLayout` with
`padding="sheet"` under a floating `SheetBand`. The band holds the glass × at the end and, on a
pushed screen, the glass back chevron at the start; the sheet's title arrives in it as the large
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

| prop            | default  | what it does                                                                                                  |
| --------------- | -------- | ------------------------------------------------------------------------------------------------------------- |
| `closeLabel`    | required | VoiceOver's label of the ×                                                                                    |
| `onClose`       | required | the ×, such as `router.dismissTo("/")`                                                                        |
| `backLabel`     | none     | VoiceOver's label of the back chevron, which goes back through `UiProvider`'s `router`; no chevron without it |
| `title`         | none     | the large title the sheet draws over the content, and the band's title                                        |
| `bandTitle`     | none     | the band's title alone, for a screen that draws its own large title                                           |
| `gap`           | `"base"` | the points between the content's children: `"14"`, `"18"`, `"20"` or `"22"`                                   |
| `scrolls`       | none     | `"child"` when the content is itself the scroll view                                                          |
| `keyboardBlock` | none     | a ref on the block that holds a field, kept whole above the keyboard, as `ScreenLayout`'s; not with `scrolls` |

- A screen that draws its own large title, inside `SettingsSheet`, draws `SettingsTitle`, or
  spreads the `largeTitle` props of `useLargeTitle()` on its own. They place the band's title and
  hide the large title from VoiceOver while the band's holds it. A large title inside a wrapper
  puts `onParentLayout` from `useLargeTitle()` on the wrapper, so the wrapper's offset counts.
- With `scrolls: "child"`, the content is the scroll view: it carries `settingsContentClasses`, the
  sheet's gutter and bottom inset, calls `useScreenScroll()`, and draws its own large title. It
  takes no `title` or `gap`.
- A sheet of another kind, such as a picker over the app, builds its header from `SheetBand` and
  `useSheetTitle()`: spread `band` on `SheetBand`, `largeTitle` on the large title, and
  `onParentLayout` on its wrapper. `SheetBand` takes a `start` slot, such as an "Edit" button, and
  `canClose={false}` draws no × and takes no `closeLabel` or `onClose`.

<!-- /README.md#settings -->

<!-- README.md#help-links -->

## Help links

The calls behind the rows that speak to the app's maker: rate, share and contact support. The app
passes its App Store id, its support address and its words; the Package holds none.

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

<!-- /README.md#help-links -->

<!-- README.md#crashscreen -->

## CrashScreen

`CrashScreen` stands in place of the app when nothing else can render, such as the root error
boundary or a failed migration. It reads no provider, since none may stand above it: React Native
primitives, coloured through the theme's tokens. It scrolls at accessibility text sizes, inside the
safe area iOS adjusts for.

```tsx
// src/app/_layout.tsx
export function ErrorBoundary({ retry }: ErrorBoundaryProps) {
  return (
    <CrashScreen
      title={i18n.t("crash.title")}
      message={i18n.t("crash.message")}
      retry={{ label: i18n.t("crash.retry"), onPress: () => void retry() }}
    />
  );
}
```

`retry` is optional: a failed migration's screen takes none, since a second migration in the same
session fails the same way.

<!-- /README.md#crashscreen -->
