# Settings, help links, Acknowledgements and the crash screen

Part of the `byarcadia-app-ui` skill. Read it to add a settings screen, a row or a switch row, the help card, the usage switch or the footer, a screen of a page sheet such as Settings, a rate, share or contact-support row, the Acknowledgements screens and a licence's text, or a screen that stands in place of the app after a crash.

## Contents

- [Settings](#settings)
- [Help links](#help-links)
- [Acknowledgements](#acknowledgements)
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
| `accessibilityRole`  | `"button"`  | `link` for a row that leaves the app, `switch` for one that toggles             |
| `classNames`         | none        | `row`, `title` and `subtitle`, each [merged over ui's own](#classnames)         |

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

| `HelpSection` prop | what it does                                                                           |
| ------------------ | -------------------------------------------------------------------------------------- |
| `supportAddress`   | the address Contact support writes to                                                  |
| `appStoreId`       | the app's App Store id; Rate and Share are not shown without it                        |
| `application`      | the app's `expo-application` module, for the version and build in the mail             |
| `labels`           | the rows' words, `shareMessage`, `opensOutside`, the mail's subject and body, `noMail` |

`UsageSwitch` is the "Share anonymous usage" switch, a bare row the app puts in a
`SettingsSection` of its own, with the section's `note` if it has one. It shows `value`, the stored
value, and calls `onTurnOn` or `onTurnOff`. The app's two calls write the stored value before their
first await, so the switch flips at once, and a flush that fails offline leaves it off. A rejection
of either goes to `UiProvider`'s `onError`. It takes an optional `hint`, as `SwitchRow` does.

`AppFooter` is the two lines Settings and About end with: `versionLabel`, given the installed
version and build, such as "Cardpost 1.4 (37)", and `maker`. It reads no provider.

### classNames

A part that takes a class merges it over ui's own with HeroUI's `cn`: a class takes the place of
ui's class for the same property, and a part that gets none draws as ui draws it. `cn` reads
Tailwind's own names, so:

- A size goes in brackets, such as `text-[13px]`. `cn` reads a size the app's theme names, such as
  `text-footnote`, as a colour: it drops the part's colour and leaves ui's size in the string.
- A size that replaces one with a `leading-*` of ui's own names its line height too, such as
  `text-[13px] leading-[18px]`.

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
| `classNames`    | none     | `title`, [merged over](#classnames) the large title the sheet draws from `title`                              |
| `scrolls`       | none     | `"child"` when the content is itself the scroll view                                                          |
| `keyboardBlock` | none     | a ref on the block that holds a field, kept whole above the keyboard, as `ScreenLayout`'s; not with `scrolls` |

- A screen that draws its own large title, inside `SettingsSheet`, draws `SettingsTitle`, or
  spreads the `largeTitle` props of `useLargeTitle()` on its own. They place the band's title and
  hide the large title from VoiceOver while the band's holds it. A large title inside a wrapper
  puts `onParentLayout` from `useLargeTitle()` on the wrapper, so the wrapper's offset counts.
  `SettingsTitle` takes a `className`, [merged over](#classnames) its own.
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

<!-- /README.md#help-links -->

<!-- README.md#acknowledgements -->

## Acknowledgements

The screens that credit each open-source work inside the app: the list, one work's licence text,
and an optional short list of the few works the app is built on in front of it. The app keeps its
`licences.json`, which `bascripts licences` writes, its routes and its words; the Package parses
the list and draws the screens on `SettingsSheet`, `SettingsSection` and `SettingsRow`. Each screen's
[content also comes without the sheet](#the-contents-without-the-sheet), for a frame of the app's own.

`createAcknowledgements` takes a `load` that returns the file unparsed, once, as the first screen
opens. A long list loads with a dynamic `import()`, so its text stays out of the app's start:

```ts
// src/modules/settings/acknowledgements.ts
import { createAcknowledgements } from "@byarcadia-app/ui";

import { captureException } from "@/infra/error-reporting";

export const acknowledgements = createAcknowledgements({
  load: async () => (await import("../../../assets/acknowledgements/licences.json")).default,
  featured: [
    { name: "suncalc" },
    { name: "heroui-native", label: "HeroUI Native" },
    { name: "expo", label: "Expo" },
  ],
  onError: captureException,
});
```

| option     | default  | what it does                                                                                     |
| ---------- | -------- | ------------------------------------------------------------------------------------------------ |
| `load`     | required | returns `licences.json` unparsed; called once, as the first screen opens                         |
| `featured` | `[]`     | the works `FeaturedAcknowledgementsScreen` puts on top, in order; each `label` names it anywhere |
| `onError`  | none     | told once of a load that rejects or a list the schema refuses, as `"load"`                       |

Each screen takes the list, its `closeLabel`, `onClose` and `backLabel` as `SettingsSheet` takes
them, and `labels`: the app's `credit(holder, licence)`, such as "© Meta Platforms, Inc. · MIT",
and `versions(versions)`, such as "Versions 0.81.0, 0.83.2", in the app's plural. A row's tap calls
the app's `onOpenLicence` with the `entry` param the licence route reads back, so the routes stay
the app's:

```tsx
// src/modules/settings/acknowledgements-labels.ts
export function useAcknowledgementsLabels(): AcknowledgementsLabels {
  const { t } = useTranslation();
  return {
    credit: (holder, licence) => t("acknowledgements.credit", { holder, licence }),
    versions: (versions) =>
      t("acknowledgements.versions", { count: versions.length, versions: versions.join(", ") }),
  };
}

// src/app/settings/acknowledgements/index.tsx
export default function Acknowledgements() {
  const { t } = useTranslation();
  const router = useRouter();

  return (
    <AcknowledgementsScreen
      acknowledgements={acknowledgements}
      title={t("acknowledgements.title")}
      note={t("acknowledgements.note")}
      labels={useAcknowledgementsLabels()}
      backLabel={t("settings.backTo", { screen: t("about.title") })}
      closeLabel={t("settings.close")}
      onClose={() => router.dismissTo("/")}
      onOpenLicence={(entry) =>
        router.navigate({ pathname: "/settings/acknowledgements/[entry]", params: { entry } })
      }
    />
  );
}

// src/app/settings/acknowledgements/[entry].tsx
export default function Licence() {
  const { t } = useTranslation();
  const router = useRouter();
  const { entry } = useLocalSearchParams<{ entry: string }>();

  return (
    <LicenceScreen
      acknowledgements={acknowledgements}
      entry={entry}
      labels={useAcknowledgementsLabels()}
      standardNote={(name, licence) => t("acknowledgements.standard", { name, licence })}
      notFound={<Redirect href="/settings/acknowledgements" />}
      backLabel={t("settings.back")}
      closeLabel={t("settings.close")}
      onClose={() => router.dismissTo("/")}
    />
  );
}
```

| screen                           | what it draws                                                                                                       |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `AcknowledgementsScreen`         | every work, its credit under its name, as one card in a list that is the sheet's scroll view; `note` under the list |
| `LicenceScreen`                  | one work's name, credit and versions, `standardNote` over a standard text, then the text in paragraphs              |
| `FeaturedAcknowledgementsScreen` | the `featured` works, then a row labelled `allLabel(count)` that calls `onOpenAll`, with `allNote` under it         |

- An app with a short list renders `FeaturedAcknowledgementsScreen` at its index route, and its
  `onOpenAll` navigates to a route of its own, such as `all`, that renders
  `AcknowledgementsScreen`.
- A row names a work by its `featured` label, or else its `name`. A name the list holds more than
  once, one entry per licence text, shows its versions on each row, and a featured one opens the
  entry of its newest version.
- The licence text wraps to the screen: the line breaks of a text hard-wrapped at 80 columns become
  spaces, a blank line parts two paragraphs, and a copyright notice or a list item keeps its own
  line. Each paragraph is its own selectable text, so a long press offers iOS's Copy for it.
- `LicenceScreen` parses `entry` itself. Once the list holds no work there, such as for a link to
  a row an older build had, it renders `notFound` in place of the screen, or an empty sheet
  without it.
- A list that fails to load or to parse goes to `onError` once, as `"load"`, whichever screens read
  it, and the screens stay empty: a list in the bundle fails the same way again, so there is no retry. Without
  `onError` the error is rethrown on a later task.
- `acknowledgementsSchema` is the schema of `licences.json`, and `Acknowledgements` its type, for a
  test of the app's own file. It refuses a work whose `text` points past `texts`.

Each screen takes `classNames`, one per part, [merged over ui's own](#classnames), so an app keeps
a look of its own, such as a serif title and 22 pt cards:

| key           | screen      | part                                                          |
| ------------- | ----------- | ------------------------------------------------------------- |
| `title`       | all three   | the large title, not the band's small one                     |
| `card`        | the lists   | a card of rows                                                |
| `cardTop`     | full list   | over `card` on the first row, such as the radius of the top   |
| `cardBottom`  | full list   | over `card` on the last row, such as the radius of the bottom |
| `separator`   | the lists   | the hairline between two rows                                 |
| `row`         | the lists   | a row itself; an `active:` class holds while it is pressed    |
| `rowName`     | the lists   | a row's title                                                 |
| `rowCredit`   | the lists   | the line under a row's title: the credit and the versions     |
| `credit`      | the licence | the lines under the title: the credit and the versions        |
| `licenceCard` | the licence | the card the licence text sits in                             |
| `licenceText` | the licence | each paragraph of the licence text                            |

The full list draws its one card a slice per row, so `card` goes on every slice: a border of the
sides goes there, and what rounds or borders an end goes on `cardTop` or `cardBottom`.
`FeaturedAcknowledgementsScreen` draws two whole cards, so its `card` takes the radius.

```tsx
<AcknowledgementsScreen
  classNames={{
    title: "font-serif",
    card: "border-x-[0.5px] border-separator",
    cardTop: "rounded-t-[22px] border-t-[0.5px]",
    cardBottom: "rounded-b-[22px] border-b-[0.5px]",
  }}
  {...props}
/>
```

Each list also takes `chevron`, a node that ends every row in place of HeroUI's chevron. With a
`row` class it gives the rows the app's own look and press, such as a heavier SF Symbol and a dim:

```tsx
<AcknowledgementsScreen
  chevron={<IconSymbol name="chevron.right" size={14} weight="semibold" color="muted" />}
  classNames={{ row: "active:opacity-60" }}
  {...props}
/>
```

### The contents without the sheet

An app with navigation of its own, such as a tab that pushes these screens under the native header,
draws a screen's content in its own frame. Each content is its screen without the sheet: no ×, no
chevron, no band, no `bg-overlay` and no title. It needs no `UiProvider`.

| content                           | the screen it is taken from      | the app's title                                    |
| --------------------------------- | -------------------------------- | -------------------------------------------------- |
| `AcknowledgementsContent`         | `AcknowledgementsScreen`         | `header`, a node over the list, 14 pt above it     |
| `FeaturedAcknowledgementsContent` | `FeaturedAcknowledgementsScreen` | `header`, a node over the cards, 22 pt above them  |
| `LicenceContent`                  | `LicenceScreen`                  | `renderHeader(name)`, 4 pt above the work's credit |

A content takes what its screen takes, but for `title`, `closeLabel`, `onClose`, `backLabel` and
`classNames.title`: the app styles the title it draws. `renderHeader` gets the name a person knows
the work by, which the frame's title often needs.

Each content is its own scroll view, a Reanimated `Animated.FlatList` for the list and an
`Animated.ScrollView` for the other two, and takes these props of it:

| prop                             | what it does                                                                |
| -------------------------------- | --------------------------------------------------------------------------- |
| `onScroll`                       | a plain handler, or a Reanimated one, such as one that brings the bar title |
| `scrollEventThrottle`            | how often a plain handler is told                                           |
| `contentInsetAdjustmentBehavior` | `"automatic"` under a native header or a tab bar                            |
| `contentContainerClassName`      | the frame's gutter, top gap and bottom inset; a content has none of its own |
| `contentContainerStyle`          | such as the height a floating header covers                                 |
| `showsVerticalScrollIndicator`   | `false` hides the indicator                                                 |
| `testID`                         | the automation id of the scroll view                                        |

```tsx
// src/modules/settings/licence-screen.tsx, a push under the native header
export function Licence() {
  const { t } = useTranslation();
  const { entry } = useLocalSearchParams<{ entry: string }>();
  const headerHeight = useHeaderHeight();
  const [hasArrived, setHasArrived] = useState(false);

  return (
    <LicenceContent
      acknowledgements={acknowledgements}
      entry={entry}
      labels={useAcknowledgementsLabels()}
      standardNote={(name, licence) => t("acknowledgements.standard", { name, licence })}
      notFound={<Redirect href="/settings/acknowledgements" />}
      renderHeader={(name) => (
        <>
          <Stack.Screen options={{ headerTitle: hasArrived ? name : "" }} />
          <SettingsTitle title={name} />
        </>
      )}
      onScroll={(event) => {
        setHasArrived(event.nativeEvent.contentOffset.y + headerHeight >= 56);
      }}
      scrollEventThrottle={16}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerClassName="px-4 pt-2 pb-8"
    />
  );
}
```

<!-- /README.md#acknowledgements -->

<!-- README.md#crashscreen -->

## CrashScreen

`CrashScreen` stands in place of the app when nothing else can render, such as the root error
boundary or a failed migration. It reads no provider, since none may stand above it: React Native
primitives and the native `SafeAreaView` of `react-native-safe-area-context`, coloured through the
theme's tokens. Its content stays clear of the safe area, centred beside a side inset such as
iPhone Duo's rail, and scrolls at accessibility text sizes.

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
