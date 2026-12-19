# Acknowledgements

Part of the `byarcadia-app-ui` skill. Read it to add the Acknowledgements screens, a licence's text or a short list of the works the app is built on.

## Contents

- [Acknowledgements](#acknowledgements)
- [The contents without the sheet](#the-contents-without-the-sheet)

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

Each screen takes `classNames`, one per part, [merged over ui's own](settings.md#classnames), so an app keeps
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
| `className`                      | the scroll view's own classes, such as a sheet's colour                     |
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
